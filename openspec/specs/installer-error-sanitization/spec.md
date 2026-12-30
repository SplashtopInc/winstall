# installer-error-sanitization Specification

## Purpose
Ensures that all installer generation and task status endpoints sanitize internal unexpected exceptions and mask sensitive system failure details while generating a unique correlation ID for tracking and server-side log correlation.

## Requirements

### Requirement: Installer generation failure sanitization
When the installer generation endpoint encounters an unhandled exception during processing or background dispatch, the endpoint MUST return HTTP 500 with a generic error message and a unique correlation ID, without exposing internal exception messages or stack traces.

#### Scenario: Unhandled failure in installer endpoint returns generic error and correlation ID
- GIVEN the installer API endpoint receives a valid or invalid build request
- WHEN an unhandled internal exception or downstream service failure occurs during processing
- THEN the response status code MUST be 500
- AND the JSON response body MUST contain `error` with value "An unexpected error occurred while processing your request."
- AND the JSON response body MUST contain a non-empty string `correlationId`
- AND the JSON response body MUST NOT expose internal error details, stack traces, or raw exception messages

### Requirement: Installer status query failure sanitization
When the installer status check endpoint encounters an unhandled exception during Redis retrieval or S3 URL generation, the endpoint MUST return HTTP 500 with a generic error message and a unique correlation ID.

#### Scenario: Unhandled failure in status endpoint returns generic error and correlation ID
- GIVEN the installer status API endpoint receives a status query request
- WHEN an unhandled exception is thrown during status inspection or presigned URL retrieval
- THEN the response status code MUST be 500
- AND the JSON response body MUST contain `error` with value "Failed to retrieve installer status."
- AND the JSON response body MUST contain a non-empty string `correlationId`
- AND the response MUST NOT include the internal raw `error.message`

### Requirement: Installer callback processing failure sanitization
When the installer completion callback endpoint encounters an unhandled exception during task status persistence, the endpoint MUST return HTTP 500 with a generic error message and a unique correlation ID.

#### Scenario: Unhandled failure in callback endpoint returns generic error and correlation ID
- GIVEN the installer callback API endpoint receives a task completion callback
- WHEN an unhandled exception occurs while updating task status in Redis
- THEN the response status code MUST be 500
- AND the JSON response body MUST contain `error` with value "Callback processing failed."
- AND the JSON response body MUST contain a non-empty string `correlationId`
- AND the response MUST NOT leak Redis connection or internal database error messages

### Requirement: Server error log correlation
Whenever an unexpected exception is caught and sanitized across installer endpoints, the server MUST emit an error log entry tagged with the identical correlation ID and the full error object.

#### Scenario: Server logs include correlation ID and original error
- GIVEN an unhandled exception occurs in any installer endpoint
- WHEN the catch block generates a correlation ID
- THEN the server error log MUST output an entry referencing that correlation ID along with the original error object
- AND any subsequent cleanup errors in the same context MUST also reference the same correlation ID

### Requirement: Frontend installer logging sanitization
The client-side installer utility MUST NOT log installer configuration details to the browser console, keeping debugging output confined to server-side logs.

#### Scenario: Installer download flow does not log config in browser
- GIVEN the user initiates an installer download in the client browser
- WHEN `downloadInstantInstaller` builds the installer configuration payload
- THEN the client MUST NOT output the installer configuration object to `console.log` regardless of environment
- AND the server-side log SHALL remain the single source of truth for installer configuration logs in development mode

### Requirement: 安装包链路的凭证与复现细节仅在开发环境记录

安装包相关服务端路由（`/api/installer`、`/api/installer/status`、`/api/installer/callback`）及 `utils/s3Client.js` MUST 遵循 `server-logging` 的日志分级原则。在 `NODE_ENV` 不等于 `development` 时（包括未设置），MUST NOT 把 S3 预签名 PUT 或 GET URL、其签名查询参数（如 `X-Amz-Signature`、`X-Amz-Credential`）或构建器（Jenkins webhook）的响应体写入任何服务端日志输出；需要记录时 MUST 只记录 `taskId`、HTTP 状态码、`correlationId` 等证据。仅当 `NODE_ENV === 'development'` 时 MAY 记录上述细节以便本地调试。该约束只作用于日志，MUST NOT 改变返回给客户端的响应或发送给构建器的参数。

#### Scenario: 生产环境生成上传 URL 时只记录 taskId
- **GIVEN** `NODE_ENV` 为 `production`，S3 已配置，且请求的配置尚无缓存对象、也无进行中的构建任务
- **WHEN** 客户端调用 `POST /api/installer` 触发构建
- **THEN** 服务端日志 MUST NOT 包含生成的预签名 PUT URL 或 `X-Amz-Signature`
- **AND** 服务端日志 MUST 包含该任务的 `taskId`

#### Scenario: 生产环境查询完成状态时只记录 taskId
- **GIVEN** `NODE_ENV` 为 `production`，S3 已配置，且任务已由构建器回调标记为完成
- **WHEN** 客户端调用 `GET /api/installer/status?taskId=<taskId>`
- **THEN** 响应 MUST 返回 HTTP 200 及预签名 `downloadUrl`
- **AND** 服务端日志 MUST NOT 包含该 `downloadUrl` 或 `X-Amz-Signature`
- **AND** 服务端日志 MUST 包含该 `taskId`

#### Scenario: 生产环境 webhook 失败时只记录状态码
- **GIVEN** `NODE_ENV` 为 `production`，且 Jenkins webhook 返回非 2xx 响应
- **WHEN** 客户端调用 `POST /api/installer` 触发构建
- **THEN** 响应 MUST 返回 HTTP 500 及通用错误文案与 `correlationId`
- **AND** 服务端错误日志 MUST 包含该 `correlationId` 与 webhook 的 HTTP 状态码
- **AND** 服务端错误日志 MUST NOT 包含 webhook 响应体内容

#### Scenario: NODE_ENV 未设置时同样不记录细节
- **GIVEN** `NODE_ENV` 未设置
- **WHEN** 上述任一路由生成预签名 URL 或收到 webhook 失败响应
- **THEN** 服务端日志 MUST NOT 包含预签名 URL、其签名查询参数或 webhook 响应体

#### Scenario: 开发环境保留完整细节日志
- **GIVEN** `NODE_ENV` 为 `development`
- **WHEN** 上述任一路由生成预签名 URL 或收到 webhook 失败响应
- **THEN** 服务端日志 MAY 输出完整的预签名 URL 与 webhook 响应体（截断至 500 字符）
