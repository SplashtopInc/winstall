# Design

## Context

见 `proposal.md`。安装包生成链路涉及三个路由与一个工具模块：

| 位置 | 预签名 URL | 现状日志 |
|---|---|---|
| `pages/api/installer.js` 缓存未命中分支 | 生成 PUT URL（900s），发给构建器（Jenkins 表单字段 `url_upload` 或直连构建器 JSON 的 `upload.upload_url`） | `console.log('[Installer] S3 PutPresignUrl:', uploadUrl)`，**无环境判断** |
| `pages/api/installer.js` 缓存命中分支 | 生成 GET URL（3600s），返回客户端 | 不记录 URL |
| `pages/api/installer/status.js` 完成分支 | 生成 GET URL（3600s），返回客户端 | `console.log('[Installer] S3 GetPresignUrl:', JSON.stringify(downloadUrl))`，**无环境判断** |
| `pages/api/installer/callback.js` | 不涉及 | 仅记录 `taskId` 与时间戳 |
| `utils/s3Client.js` | 生成 URL 的函数本身 | 不记录 URL（仅记录初始化信息与自定义 endpoint） |

同一文件中已有按环境区分日志的先例，且写法统一为 `process.env.NODE_ENV === 'development'`：

- `installer.js` 的 `Config` 日志仅在开发环境输出；
- `installer.js` 的 `WebhookUrl` 在开发环境输出完整 URL，其他环境只输出 hostname；
- `installer.js` 的 `BuilderUrl` 仅在开发环境输出。

运行环境中 `NODE_ENV` 的取值：`next dev` 为 `development`；`next start`、`ecosystem.config.js`、`Dockerfile`、`docker-compose.yml` 均为 `production`；`node --test` 下默认未设置。

## Goals / Non-Goals

**Goals:**
- 非开发环境（包括 `NODE_ENV` 未设置）的任何日志输出中都不出现预签名 PUT/GET URL 或其签名查询参数。
- 非开发环境仍保留一条可检索的日志，记录 `taskId`，便于与 S3 对象键 `installers/<taskId>.exe` 对应排查。
- 开发环境保持现有完整 URL 日志，方便本地联调（MinIO 等）。
- 改动最小、零依赖、不改变任何 API 契约。

**Non-Goals:**
- 不改变预签名 URL 的生成方式、有效期或签名范围。
- 不实现上传凭证防覆盖（如 `IfNoneMatch`）、内容校验和绑定（如 `ChecksumSHA256`）、构建完成后校验对象再命中缓存等加固。这部分属于缓存完整性问题，需另开变更评审（涉及 Jenkins 构建器侧配合）。
- 不改变发送给 Jenkins / 直连构建器的参数（`url_upload` / `upload_url`）。
- 不引入日志库或通用脱敏中间件。

## Decisions

### 决策 1: 以 `NODE_ENV === 'development'` 白名单判断，而不是 `!== 'production'`
- **方案**:
  ```javascript
  if (process.env.NODE_ENV === 'development') {
      console.log('[Installer] S3 PutPresignUrl:', uploadUrl);
  } else {
      console.log('[Installer] S3 PutPresignUrl generated for TaskId:', taskId);
  }
  ```
  `status.js` 中 GET URL 同理（`S3 GetPresignUrl generated for TaskId:`）。
- **原因**: 默认安全——`NODE_ENV` 未设置、拼写错误或为 `test`/`staging` 等值时都不会输出凭证；与同文件现有 `Config`/`WebhookUrl`/`BuilderUrl` 的写法一致，审阅成本最低。
- **替代方案**:
  - `!== 'production'`：被拒绝，`NODE_ENV` 未设置或为其他值时仍会泄漏。
  - 完全删除 URL 日志：被拒绝，项目成员要求保留开发环境的调试能力。
  - 只记录 URL 去掉查询串后的部分：被拒绝，信息量与 `taskId` 等价但更容易在后续修改中误带签名参数。

### 决策 2: 非开发环境记录 `taskId` 而非对象键
- **方案**: 日志只输出 `taskId`。
- **原因**: `taskId` 已在同一请求的 `[Installer] TaskId (Hash):` 日志中出现，不新增暴露面；对象键可由 `installers/<taskId>.exe` 直接推出。`taskId` 本身不是写入或读取 S3 的凭证。
- **说明**: `status.js` 中的 `taskId` 来自查询参数，但该日志位于 Redis 中已存在 `installer:task:<taskId>` 且值非 `'0'` 的分支之后，只有真实存在的任务哈希才能走到这里，不构成日志注入入口。

### 决策 3: `utils/s3Client.js` 不做改动
- **原因**: 已逐行确认该模块的三处日志（未配置提示、自定义 endpoint、初始化完成）均不包含预签名 URL；URL 生成函数不写日志。

### 决策 4: 用单元测试固化行为
- **方案**: 新增 `test/installerPresignLogRedaction.test.js`，沿用现有 `test/installerSanitizeError.test.js` / `test/installerCacheRoute.test.js` 的加载方式（`next/babel` 转译 + mock Redis / S3 client），捕获 `console.log`：
  - `NODE_ENV=production`：`installer.js` 缓存未命中与 `status.js` 完成分支的日志中不包含 `X-Amz-Signature`，也不包含返回给客户端的 `downloadUrl`；包含 `taskId`。
  - `NODE_ENV=development`：仍输出完整 URL。
- **原因**: 防止后续修改把凭证日志加回去而测试无感知。

## Risks / Trade-offs

- **[生产排查信息减少]** 运维无法再从日志直接拿到可用的上传/下载 URL。
  - *Mitigation*: 日志保留 `taskId`，可据此在 S3 中定位对象，或按需重新签发 URL；这正是期望的效果——凭证不应沉淀在日志中。
- **[修复范围有限]** 本次只消除日志这一泄漏面。PUT URL 仍会作为构建参数发送给 Jenkins，且其签名不绑定内容、可在有效期内重复覆盖共享对象；持有者（包括能查看 Jenkins 构建参数的人）仍可替换缓存的安装包。
  - *Mitigation*: 已列入 Non-Goals，建议另开变更处理缓存完整性（防覆盖 + 校验和绑定 + 缓存命中前校验）。
- **[构建器错误响应体回显]** `installer.js` 在 webhook 失败时会把响应体前 500 字符放进 `Error` 并由 `console.error` 记录。若构建器在错误页中回显请求参数，PUT URL 可能经由该路径进入日志。该路径依赖外部系统行为，当前代码本身不输出 URL。
  - *待评审决定*: 是否在本次一并对该错误文本中的 `uploadUrl`（含 URL 编码形式）做替换脱敏。默认**不纳入**，以保持最小改动；如评审认为需要，可作为任务 1.3 追加。

## Open Questions

1. 构建器错误响应体回显的脱敏（见上）是否纳入本次变更？
2. 缓存完整性加固是否需要立即另开 change 跟进？
