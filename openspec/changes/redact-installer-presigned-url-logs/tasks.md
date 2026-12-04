# Tasks

## 1. 安装包链路日志按环境分级

- [x] 1.1 修改 `pages/api/installer.js`：将 `console.log('[Installer] S3 PutPresignUrl:', uploadUrl)` 包入 `process.env.NODE_ENV === 'development'` 判断；其他环境改为 `console.log('[Installer] S3 PutPresignUrl generated for TaskId:', taskId)`，`CallbackUrl` 日志保持不变
- [x] 1.2 修改 `pages/api/installer.js`：Jenkins webhook 失败时，仅在开发环境读取响应体并把前 500 字符拼入错误消息；其他环境错误消息为 `Webhook request failed (<status>)`
- [x] 1.3 修改 `pages/api/installer/status.js`：将 `console.log('[Installer] S3 GetPresignUrl:', ...)` 包入 `process.env.NODE_ENV === 'development'` 判断；其他环境改为 `console.log('[Installer] S3 GetPresignUrl generated for TaskId:', taskId)`
- [x] 1.4 复核 `utils/s3Client.js` 及三个安装包路由中的全部 `console.*` 调用，确认非开发环境下不再输出预签名 URL、签名查询参数或构建器响应体

## 2. 验证与回归测试

- [x] 2.1 执行 `npm test`，确认现有测试全部通过（现有测试覆盖安装包路由的 HTTP 状态码与响应体契约；本次不改变接口，不新增单元测试，单元测试中不对日志输出做断言）
- [ ] 2.2 人工核验日志（由评审人执行）：分别在 `NODE_ENV=production` 与 `NODE_ENV=development` 下触发一次缓存未命中构建、一次完成状态查询与一次 webhook 失败，确认生产环境日志只含 `taskId` / 状态码 / `correlationId`，开发环境日志保持原样

## Workflow follow-up

- 审核通过并完成测试后执行归档操作（`server-logging` 归档至 `openspec/specs/server-logging/spec.md`）。
- 后续跟进（单独开变更）：`utils/fetchWinstallAPI.js` 错误响应体日志按 `server-logging` 整改；安装包缓存完整性加固。
