# Spec Delta

## ADDED Requirements

### Requirement: 预签名 URL 不得写入非开发环境日志

安装包相关服务端路由（`/api/installer`、`/api/installer/status`、`/api/installer/callback`）及 `utils/s3Client.js` 在 `NODE_ENV` 不等于 `development` 时（包括未设置），MUST NOT 把 S3 预签名 PUT 或 GET URL、或其签名查询参数（如 `X-Amz-Signature`、`X-Amz-Credential`）写入任何服务端日志输出。需要记录时 MUST 只记录 `taskId`（或由其推出的对象键）。仅当 `NODE_ENV === 'development'` 时 MAY 记录完整预签名 URL 以便本地调试。该约束只作用于日志，MUST NOT 改变返回给客户端的 `downloadUrl` 或发送给构建器的上传 URL。

#### Scenario: 生产环境生成上传 URL 时只记录 taskId
- **GIVEN** `NODE_ENV` 为 `production`，S3 已配置，且请求的配置尚无缓存对象、也无进行中的构建任务
- **WHEN** 客户端调用 `POST /api/installer` 触发构建
- **THEN** 服务端日志 MUST NOT 包含生成的预签名 PUT URL 或 `X-Amz-Signature`
- **AND** 服务端日志 MUST 包含该任务的 `taskId`
- **AND** 发送给构建器的上传 URL MUST 与改动前一致

#### Scenario: 生产环境查询完成状态时只记录 taskId
- **GIVEN** `NODE_ENV` 为 `production`，S3 已配置，且任务已由构建器回调标记为完成
- **WHEN** 客户端调用 `GET /api/installer/status?taskId=<taskId>`
- **THEN** 响应 MUST 返回 HTTP 200 及预签名 `downloadUrl`
- **AND** 服务端日志 MUST NOT 包含该 `downloadUrl` 或 `X-Amz-Signature`
- **AND** 服务端日志 MUST 包含该 `taskId`

#### Scenario: NODE_ENV 未设置时同样不记录预签名 URL
- **GIVEN** `NODE_ENV` 未设置
- **WHEN** 上述任一路由生成预签名 URL
- **THEN** 服务端日志 MUST NOT 包含该预签名 URL 或其签名查询参数

#### Scenario: 开发环境保留完整 URL 日志
- **GIVEN** `NODE_ENV` 为 `development`
- **WHEN** 上述任一路由生成预签名 URL
- **THEN** 服务端日志 MAY 输出完整的预签名 URL
