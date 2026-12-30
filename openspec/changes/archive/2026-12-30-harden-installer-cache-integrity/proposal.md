# Proposal

## Why

Instant installer 使用内容寻址缓存：S3 key 为 `installers/<hash>.exe`，`hash` 由构建器版本、`RC_UPDATE_ID` 与公开配置确定性计算，同一配置的所有访客共享同一对象，对象保留 30 天。缓存命中时服务端只用 `HeadObject` 确认对象存在即签发下载链接，**从不校验对象内容**——S3 上该 key 下是什么字节，访客就下载并运行什么。

当前流程中有两处缺口，使 Jenkins 以外的一方有机会改变共享对象或任务状态：

1. **上传凭证直接指向共享 key，且可重复使用。** 缓存未命中时服务端为 `installers/<hash>.exe` 生成 900 秒有效的预签名 PUT URL 交给构建器。S3 预签名 PUT 不是一次性的，正常构建上传之后，有效期内的任何持有者仍可再次 PUT 覆盖该对象，之后所有命中缓存的访客都会拿到被替换的可执行文件，直到对象过期。引入内容寻址缓存（commit `b7421b6`）之前 key 是每请求随机 UUID，泄漏只影响单个请求；现在影响的是同配置的全部后续访客。该 URL 曾在所有环境写入日志（由 `redact-installer-presigned-url-logs` 修复），历史日志与任何其他意外泄漏渠道都构成风险。
2. **回调接口无鉴权。** `GET /api/installer/callback?taskId=<hash>` 只凭 `taskId` 即可把任务标记为已完成，而 `taskId` 会返回给请求者、也可自行计算。任何人都能在构建完成前触发回调，使轮询方拿到指向尚不存在对象的下载链接（404），并破坏请求合并。

Jenkins 是运行在私有网络中的可信服务器。本变更的目标是：**构建完成后，任何旧的或泄漏的上传 URL 都无法改变后续访客拿到的文件；只有持有本次构建一次性 token 的调用方（即 Jenkins）才能完成任务。**

## What Changes

- 上传改为写入每次构建随机生成的暂存 key `uploads/<uploadId>.exe`，预签名 PUT URL 只授权写该暂存 key；`installers/<hash>.exe` 只由服务端用自身凭证写入。
- 回调 URL 增加每次构建随机生成的一次性 `token` 查询参数；服务端在 Redis 保存 `uploadId` 与 `token`（与任务同 TTL）。
- 回调接口校验 `token`（常量时间比较），通过后先作废该 token，再由服务端把暂存对象复制到 `installers/<hash>.exe`、删除暂存对象，最后把任务标记为已完成。token 缺失或不匹配返回 HTTP 403，任务状态不变。
- 回调 URL 含 token，属于凭证：其日志按 `server-logging` 仅在开发环境输出（非开发环境只记录 `taskId`）。
- Jenkins webhook 模式与 BuilderBase S3 异步模式同样适用；BuilderBase 同步流模式不涉及 S3，不受影响。
- 缓存命中路径、状态查询路径与客户端行为保持不变。
- 新增针对回调接口的契约测试（HTTP 状态码与随后状态查询的结果），不对日志或 S3 调用参数做断言。

## Capabilities

### New Capabilities
<!-- 无 -->

### Modified Capabilities
- `install-export`: 新增需求，约束缓存对象只能由服务端在回调鉴权通过后写入，回调必须携带一次性 token。

## Impact

- 受影响代码：`pages/api/installer.js`、`pages/api/installer/callback.js`、`utils/s3Client.js`
- 新增测试：回调接口契约测试（文件名实施时按 lowerCamelCase 命名）
- API：
  - `/api/installer/callback` 新增必需查询参数 `token`；缺失或错误返回 403。构建器只需原样调用收到的 `url_callback` / `callback_url`，无需改动（待确认，见 `design.md` Open Questions）。
  - `/api/installer`、`/api/installer/status` 的请求与响应不变。
- S3：
  - 在现有 bucket 内新增 `uploads/` 前缀用于暂存（不是新 bucket，前缀在首次上传时自动出现）。
  - 应用使用的 S3 凭证需要对 bucket 内对象具备 `s3:GetObject`、`s3:PutObject`、`s3:DeleteObject`。当前凭证对整个 bucket 有读写权限，只需确认包含 `s3:DeleteObject`；缺少时功能不受影响，仅暂存对象不能即时删除，由生命周期规则清理。
  - 生命周期规则配置在 bucket 上：现有 30 天规则若覆盖整个 bucket，也会清理 `uploads/`；可选为 `uploads/` 单独配置更短（如 1 天）的规则。
- 运维（由项目成员手动执行，不属于代码任务）：上线前删除 `installers/` 下全部现有对象，确保不残留旧流程上传的 exe；不调整 `WINSTALL_BUILDER_RC_UPDATE_ID`。
- 依赖：零新增依赖（`@aws-sdk/client-s3` 已提供 `CopyObjectCommand` / `DeleteObjectCommand`）。
- 前置依赖：`redact-installer-presigned-url-logs` 先落地。
