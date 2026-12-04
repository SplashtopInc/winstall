# Tasks

## 1. 预签名 URL 日志按环境脱敏

- [ ] 1.1 修改 `pages/api/installer.js`：将 `console.log('[Installer] S3 PutPresignUrl:', uploadUrl)` 包入 `process.env.NODE_ENV === 'development'` 判断；其他环境改为 `console.log('[Installer] S3 PutPresignUrl generated for TaskId:', taskId)`，`CallbackUrl` 日志保持不变
- [ ] 1.2 修改 `pages/api/installer/status.js`：将 `console.log('[Installer] S3 GetPresignUrl:', ...)` 包入 `process.env.NODE_ENV === 'development'` 判断；其他环境改为 `console.log('[Installer] S3 GetPresignUrl generated for TaskId:', taskId)`
- [ ] 1.3 复核 `utils/s3Client.js` 及三个安装包路由中的全部 `console.*` 调用，确认非开发环境下不再输出任何预签名 URL 或签名查询参数

## 2. 验证与回归测试

- [ ] 2.1 执行 `npm test`，确认现有测试全部通过（现有测试覆盖安装包路由的 HTTP 状态码与响应体契约；本次不改变接口，不新增单元测试，单元测试中不对日志输出做断言）
- [ ] 2.2 人工核验日志（由评审人执行）：分别在 `NODE_ENV=production` 与 `NODE_ENV=development` 下触发一次缓存未命中构建与一次完成状态查询，确认生产环境日志不含预签名 URL 及签名参数，开发环境日志保持原样

## Workflow follow-up

- 审核通过并完成测试后执行归档操作。
