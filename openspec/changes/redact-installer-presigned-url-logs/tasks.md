# Tasks

## 1. 预签名 URL 日志按环境脱敏

- [ ] 1.1 修改 `pages/api/installer.js`：将 `console.log('[Installer] S3 PutPresignUrl:', uploadUrl)` 包入 `process.env.NODE_ENV === 'development'` 判断；其他环境改为 `console.log('[Installer] S3 PutPresignUrl generated for TaskId:', taskId)`，`CallbackUrl` 日志保持不变
- [ ] 1.2 修改 `pages/api/installer/status.js`：将 `console.log('[Installer] S3 GetPresignUrl:', ...)` 包入 `process.env.NODE_ENV === 'development'` 判断；其他环境改为 `console.log('[Installer] S3 GetPresignUrl generated for TaskId:', taskId)`
- [ ] 1.3 复核 `utils/s3Client.js` 及三个安装包路由中的全部 `console.*` 调用，确认非开发环境下不再输出任何预签名 URL 或签名查询参数

## 2. 验证与回归测试

- [ ] 2.1 新增 `test/installerPresignLogRedaction.test.js`：在 `NODE_ENV=production` 下断言 `installer.js`（缓存未命中）与 `status.js`（完成分支）的 `console.log` 输出不含 `X-Amz-Signature` 与返回的 `downloadUrl`、包含 `taskId`；在 `NODE_ENV=development` 下断言仍输出完整 URL
- [ ] 2.2 执行 `npm test`，确认全部测试通过、现有客户端行为与 API 响应无变化

## Workflow follow-up

- 审核通过并完成测试后执行归档操作。
