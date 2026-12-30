# Design

## Context

见 `proposal.md`。当前流程：

```
POST /api/installer
  ├─ HeadObject installers/<hash>.exe 存在 → 签发 GET URL，200（缓存命中）
  ├─ Redis installer:task:<hash> == '0' → 202（请求合并）
  └─ 缓存未命中
       Redis installer:task:<hash> = '0'（TTL 3600）
       PUT URL → installers/<hash>.exe（900s）
       callback URL → /api/installer/callback?taskId=<hash>
       发送给 Jenkins（url_upload / url_callback）或 BuilderBase（upload.upload_url / upload.callback_url）

Jenkins：构建 → PUT 上传 → GET callback URL
GET /api/installer/callback → Redis installer:task:<hash> = uploadedAt
GET /api/installer/status   → 值非 '0' → 签发 GET URL，200
```

问题在于：PUT URL 直接指向被所有访客共享的 key，且有效期内可重复使用；回调只凭可公开推算的 `taskId` 即可完成任务。

信任边界：Jenkins 是私有网络内的可信服务器，Jenkins 持有上传 URL 与回调 URL 视为可接受。需要防御的是 Jenkins 以外的持有者（历史日志、意外泄漏的旧 URL、任意调用回调接口的外部请求）。

`utils/redisClient.js` 在未配置 Redis 时回退为文件缓存，只提供 `get` / `setEx` / `del`，没有原子的 get-and-delete。

## Goals / Non-Goals

**Goals:**
- 构建完成后，旧的或泄漏的上传 URL 无法改变 `installers/<hash>.exe` 的内容。
- `installers/<hash>.exe` 只由服务端在回调鉴权通过后写入。
- 只有持有本次构建一次性 token 的调用方能把任务标记为完成。
- 构建器侧无需改动；客户端、缓存命中路径与状态查询接口不变。

**Non-Goals:**
- 不防御可信边界内（Jenkins 及其所在私有网络）的恶意行为；上传完成到回调之间的数秒窗口内，同时持有上传 URL 与回调 URL 的一方仍可替换暂存对象，该残余风险已评审接受。
- 不做内容校验和绑定（方案 C）与 S3 条件写（方案 B）。
- 不为 `/api/installer/status` 增加鉴权：安装包由公开配置构建，相同配置对所有人一致，不存在机密性损失。
- 不迁移或清理现有缓存对象（由项目成员手动删除 `installers/` 下全部对象）。
- 不再考虑 MinIO 兼容性（本地开发改用真实 S3 测试账号或其他存储方案）。

## Decisions

### 决策 1: 暂存 key + 服务端复制（方案 A）
- **方案**:
  - 缓存未命中时生成 `uploadId = randomUUID()`，预签名 PUT URL 指向 `uploads/<uploadId>.exe`（有效期仍为 900 秒，`ContentType` 不变）。
  - 回调鉴权通过后，服务端执行 `CopyObject`（`uploads/<uploadId>.exe` → `installers/<hash>.exe`），成功后 `DeleteObject` 删除暂存对象（删除失败只记录错误，不影响任务完成，由生命周期规则兜底）。
- **原因**: 上传凭证与被分发的对象彻底分离。构建完成后，PUT URL 只能写一个永远不会被分发的暂存 key；`installers/` 的唯一写入者是服务端自身。仅改服务端，构建器原样使用收到的 URL 即可。
- **替代方案**:
  - 方案 B（S3 条件写 `If-None-Match: *`）：需要构建器上传时带上该请求头，且无法防御"抢先上传"。被拒绝。
  - 方案 C（校验和绑定）：需要构建器计算并上报 SHA-256，改动最大。在 Jenkins 可信的前提下收益不足。被拒绝。

### 决策 2: 回调一次性 token
- **方案**:
  - 缓存未命中时生成 `callbackToken = randomBytes(32).toString('base64url')`，加入回调 URL 查询参数 `token`。
  - Redis 新增 `installer:upload:<hash>` = `JSON.stringify({ uploadId, callbackToken })`，TTL 与任务 key 相同（3600 秒）。
  - 回调处理顺序：
    1. 读取 `installer:upload:<hash>`；不存在 → 404（与现有 "Task not found" 一致）。
    2. 对请求 token 与存储 token 分别做 SHA-256 后用 `crypto.timingSafeEqual` 比较；缺失或不匹配 → 403，任务状态不变。
    3. 删除 `installer:upload:<hash>`，作废 token（先作废再执行复制，避免同一 token 被重放）。
    4. S3 已配置时执行决策 1 的复制与删除。
    5. 设置 `installer:task:<hash>` = `uploadedAt`（TTL 3600），返回 200。
  - 复制失败（如构建器未上传就回调、暂存对象不存在）：按 `installer-error-sanitization` 返回 500 与 `correlationId`，并删除 `installer:task:<hash>`，使后续请求可重新触发构建，而不是让轮询方一直停在进行中或拿到 404 链接。
- **原因**: 回调 URL 只发给构建器，token 随机且一次性，外部无法推算；以 Redis 记录为准也自然处理了"同一 hash 的旧构建回调晚到"——新构建会覆盖记录，旧 token 校验失败。
- **说明**: 文件缓存回退不支持原子 get-and-delete，步骤 1–3 之间存在极小的并发窗口；两个携带同一有效 token 的并发回调最多导致同一暂存对象被复制两次，结果一致，可接受。
- **替代方案**: HMAC 签名回调 URL（无需存储）：需要额外的密钥配置，且无法做到一次性。被拒绝。

### 决策 3: 回调 URL 视为凭证，按 `server-logging` 记录日志
- **方案**: `installer.js` 中 `console.log('[Installer] CallbackUrl:', callbackUrl)` 仅在 `NODE_ENV === 'development'` 时输出；其他环境不输出回调 URL（`taskId` 已有独立日志）。
- **原因**: 回调 URL 含一次性 token，符合 `server-logging` 中"凭证不得写入非开发环境日志"的要求。

### 决策 4: `utils/s3Client.js` 接口调整
- **方案**:
  - `generatePutPresignedUrl(uploadId, expiresIn)`：key 改为 `uploads/<uploadId>.exe`（该函数只有 `installer.js` 一处调用）。
  - 新增 `promoteUpload(uploadId, taskId)`：执行 `CopyObject` 与 `DeleteObject`。
  - `generateGetPresignedUrl`、`checkS3FileExists` 不变，仍只针对 `installers/<taskId>.exe`。
- **原因**: 保持 S3 key 规则集中在一个模块，路由只传标识。

### 决策 5: 测试聚焦回调接口契约
- **方案**: 新增回调接口测试，沿用现有路由测试的加载方式；S3 只在客户端边界 mock（`send` 返回成功或抛出 `NoSuchKey`），Redis 使用文件缓存回退。只断言 HTTP 状态码与响应体，以及随后调用 `/api/installer/status` 的结果：
  - token 缺失或错误 → 403；随后 status 仍为 202（进行中）。
  - token 正确 → 200；随后 status 为 200 且含 `downloadUrl`。
  - 同一 token 第二次回调 → 404（token 已作废）。
  - 暂存对象不存在（S3 抛 `NoSuchKey`）→ 500 且含 `correlationId`；随后 status 为 404（任务已清除，可重新构建）。
- **不做**: 不断言 S3 命令参数（如 `CopySource`）、不断言日志输出、不断言 Redis 内部 key 结构。
- **原因**: 遵循项目测试规范，只验证对外接口契约。

## Risks / Trade-offs

- **[构建器兼容性]** 若 Jenkins 脚本解析或改写 `url_upload` / `url_callback`（例如丢弃查询串、按路径推断 key），上传或回调会失败。
  - *Mitigation*: 上线前与 Jenkins 脚本维护者确认（见 Open Questions）；失败表现为构建任务报错，不会产生错误的缓存对象。
- **[回调延迟增加]** 回调内同步执行 `CopyObject`，响应时间增加数百毫秒。
  - *Mitigation*: 安装包体积远小于 `CopyObject` 单次 5GB 上限；构建器回调通常不敏感于该延迟。
- **[S3 权限不足]** 当前凭证对整个 bucket 有读写权限，复制所需的 `GetObject` / `PutObject` 已具备；若缺少 `DeleteObject`，暂存对象删除失败只记录错误，不影响任务完成。
  - *Mitigation*: 上线前确认凭证包含 `s3:DeleteObject`，否则由生命周期规则清理暂存对象。
- **[暂存对象残留]** 构建失败或删除失败会遗留 `uploads/` 下的对象。
  - *Mitigation*: 配置 `uploads/` 短期生命周期规则。

## Open Questions

1. Jenkins 脚本是否原样使用两个 URL？需要 Jenkins 脚本维护者确认：
   - `url_upload`：变更后仅路径由 `installers/<hash>.exe` 变为 `uploads/<uuid>.exe`，查询串结构不变。要求脚本把整串作为不透明字符串发起 HTTP PUT（请求体为 exe），不从中解析 bucket / key。签名只覆盖 `host` 头（`X-Amz-SignedHeaders=host`），`Content-Type` 不影响签名。
   - `url_callback`：变更后由 `?taskId=<hash>` 变为 `?taskId=<hash>&token=<token>`。要求脚本对整串发起 HTTP GET 并保留完整查询串，不自行拼接回调地址；若以未加引号的方式插入 shell 命令，`&` 会截断命令（`url_upload` 已含 `&`，若两者用法一致则不受影响）。
   - 若无法确认，备选方案：回调 URL 只携带单个参数 `?token=<token>`，服务端以 token 反查任务，避免 URL 中出现 `&`；代价是回调接口参数形式变化更大。
