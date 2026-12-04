# Proposal

## Why

安装包生成链路会为 S3 对象 `installers/<taskId>.exe` 生成预签名 URL：

- `pages/api/installer.js` 在缓存未命中时生成 900 秒有效的预签名 PUT URL（上传凭证），并在**所有环境**下用 `console.log('[Installer] S3 PutPresignUrl:', uploadUrl)` 原样写入日志。
- `pages/api/installer/status.js` 在任务完成后生成 3600 秒有效的预签名 GET URL（下载凭证），同样在**所有环境**下用 `console.log('[Installer] S3 GetPresignUrl:', ...)` 写入日志。

预签名 URL 是持有即可使用的凭证（bearer capability），签名参数（`X-Amz-Signature`、`X-Amz-Credential` 等）就在 URL 里。自引入内容寻址缓存（`taskId` 为配置的确定性哈希、对象被同配置的所有后续请求共享）后，PUT URL 一旦泄漏，持有者就能在有效期内覆盖共享对象，之后命中缓存的所有访客都会下载到被替换的可执行文件。生产环境日志由 pm2 写入 `./logs/out.log`，在 Docker 下进入容器 stdout 及其日志采集链路，能读取日志的人员或系统范围明显大于应当持有上传凭证的范围。

本次变更按项目成员要求做**最小修复**：预签名 URL 只在开发环境（`NODE_ENV === 'development'`）写入日志；其他环境只记录 `taskId`。

## What Changes

- 修改 `pages/api/installer.js`：仅当 `NODE_ENV === 'development'` 时记录完整的预签名 PUT URL；其他环境改为记录 `taskId`（不含 URL 及任何签名参数）。`CallbackUrl` 日志保持不变（不含凭证）。
- 修改 `pages/api/installer/status.js`：仅当 `NODE_ENV === 'development'` 时记录完整的预签名 GET URL；其他环境改为记录 `taskId`。
- 复核 `utils/s3Client.js`：确认其中没有其他记录预签名 URL 的日志（现状已确认没有，无需改动）。
- 新增单元测试：在 `NODE_ENV=production` 下调用两个路由，断言任何 `console.log` 输出中都不出现预签名 URL 或 `X-Amz-Signature`；在 `NODE_ENV=development` 下仍保留完整 URL 日志。
- 不改变任何 API 响应：客户端仍然拿到同样的 `downloadUrl`，构建器仍然拿到同样的 `url_upload` / `upload_url`。

## Capabilities

### New Capabilities
<!-- 无 -->

### Modified Capabilities
- `installer-error-sanitization`: 新增一条需求，约束安装包相关路由在非开发环境下不得把 S3 预签名 URL 写入服务端日志。

## Impact

- 受影响代码：`pages/api/installer.js`、`pages/api/installer/status.js`
- 新增测试：`test/installerPresignLogRedaction.test.js`
- API 响应：无变化。
- 日志：生产/预发等非开发环境的日志中不再出现预签名 URL，改为 `taskId`；开发环境日志不变。依赖完整 URL 日志排查问题的运维流程需改为按 `taskId` 检索（S3 对象键为 `installers/<taskId>.exe`）。
- 依赖：零新增依赖。
- 不在本次范围（见 `design.md` 的 Non-Goals）：上传凭证防覆盖、校验和绑定等加固。
