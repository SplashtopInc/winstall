# Proposal

## Why

安装包生成链路会为 S3 对象 `installers/<taskId>.exe` 生成预签名 URL：

- `pages/api/installer.js` 在缓存未命中时生成 900 秒有效的预签名 PUT URL（上传凭证），并在**所有环境**下用 `console.log('[Installer] S3 PutPresignUrl:', uploadUrl)` 原样写入日志。
- `pages/api/installer/status.js` 在任务完成后生成 3600 秒有效的预签名 GET URL（下载凭证），同样在**所有环境**下用 `console.log('[Installer] S3 GetPresignUrl:', ...)` 写入日志。
- `pages/api/installer.js` 在 Jenkins webhook 失败时，把响应体前 500 字符拼进 `Error` 消息，由 catch 块在**所有环境**下用 `console.error` 输出。若构建器在错误页中回显请求参数，上传 URL 与 webhook 凭证会随之进入日志。

预签名 URL 是持有即可使用的凭证（bearer capability），签名参数（`X-Amz-Signature`、`X-Amz-Credential` 等）就在 URL 里。自引入内容寻址缓存（`taskId` 为配置的确定性哈希、对象被同配置的所有后续请求共享）后，PUT URL 一旦泄漏，持有者就能在有效期内覆盖共享对象，之后命中缓存的所有访客都会下载到被替换的可执行文件。生产环境日志由 pm2 写入 `./logs/out.log`，在 Docker 下进入容器 stdout 及其日志采集链路，能读取日志的人员或系统范围明显大于应当持有上传凭证的范围。

问题的根源是缺少统一的服务端日志分级原则：哪些信息可以进生产日志、哪些只能在开发环境输出，此前由各处代码自行判断。本次变更在修复安装包链路的同时，把该原则沉淀为规范，供后续新增业务遵循。

## What Changes

- 新增通用能力 `server-logging`：生产环境日志只记录事件、结果（成功/失败）与判断问题性质所需的证据（状态码、错误类型、关联 ID、非敏感标识等）；为复现问题所需的细节（请求/响应体、外部系统返回文本、完整 URL、配置、用户资料）与任何凭证只在开发环境（`NODE_ENV === 'development'`）输出。
- 修改 `pages/api/installer.js`：
  - 仅在开发环境记录完整的预签名 PUT URL；其他环境改为记录 `taskId`。`CallbackUrl` 日志保持不变（不含凭证）。
  - Jenkins webhook 失败时，仅在开发环境把响应体（前 500 字符）拼入错误消息；其他环境错误消息只保留 HTTP 状态码。
- 修改 `pages/api/installer/status.js`：仅在开发环境记录完整的预签名 GET URL；其他环境改为记录 `taskId`。
- 复核 `utils/s3Client.js`：确认其中没有记录预签名 URL 的日志（现状已确认没有，无需改动）。
- 测试：不新增单元测试（单元测试只覆盖接口契约，不对日志输出断言）；执行 `npm test` 回归，日志效果由人工核验。
- 不改变任何 API 响应：客户端仍然拿到同样的 `downloadUrl` 与错误响应，构建器仍然拿到同样的 `url_upload` / `upload_url`。

## Capabilities

### New Capabilities
- `server-logging`: 定义服务端日志在生产环境与开发环境之间的分级原则，适用于所有服务端代码与后续新增业务。

### Modified Capabilities
- `installer-error-sanitization`: 新增一条需求，约束安装包相关路由在非开发环境下不得把预签名 URL 与构建器响应体写入服务端日志。

## Impact

- 受影响代码：`pages/api/installer.js`、`pages/api/installer/status.js`
- 新增规范：`openspec/specs/server-logging/spec.md`（归档后）
- API 响应：无变化。
- 日志：非开发环境日志中不再出现预签名 URL 与 Jenkins 响应体，改为 `taskId` 与 HTTP 状态码；开发环境日志不变。依赖完整 URL 或响应体排查问题的运维流程需改为按 `taskId` / `correlationId` 检索，必要时在开发环境复现。
- 依赖：零新增依赖。
- 测试：无新增；日志人工核验。
- 已知不符合新原则的现有代码（不在本次范围，见 `design.md`）：`utils/fetchWinstallAPI.js` 在所有环境输出后端错误响应体。
- 不在本次范围：上传凭证防覆盖、回调鉴权等缓存完整性加固，另开变更处理。
