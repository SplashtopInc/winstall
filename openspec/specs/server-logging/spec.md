# server-logging Specification

## Purpose

定义服务端日志在生产环境与开发环境之间的分级原则：生产环境只记录"发生了什么、是否成功、以及判断问题性质所需的证据"，为复现问题所需的细节与任何凭证只在开发环境输出。该原则适用于所有服务端代码，后续新增业务在 proposal / design 阶段 MUST 按此规划日志。

## Requirements

### Requirement: 生产环境日志只记录事件、结果与证据

当 `NODE_ENV` 不等于 `development` 时（包括未设置、`production`、`test`、`staging` 等任意其他值），服务端日志 MUST 只包含以下类别的信息：事件名称、结果（成功/失败）、以及判断问题性质所需的证据——HTTP 状态码、错误类型或名称、关联 ID（`correlationId`）、非敏感业务标识（如任务 ID、资源 ID）、耗时、外部服务 hostname。错误日志 MAY 输出 error 对象（含堆栈），但由业务代码构造的错误消息 MUST 同样遵循本原则。

#### Scenario: 外部服务调用失败时生产环境记录状态码与关联 ID
- **GIVEN** `NODE_ENV` 为 `production`
- **WHEN** 服务端调用外部服务（如构建器、后端 API）返回非 2xx 响应
- **THEN** 服务端日志 MUST 记录该事件失败、HTTP 状态码及关联 ID 或业务标识
- **AND** 服务端日志 MUST NOT 记录外部服务的响应体

#### Scenario: 成功事件在生产环境只记录事件与标识
- **GIVEN** `NODE_ENV` 为 `production`
- **WHEN** 服务端完成一次业务事件（如生成下载链接、触发构建）
- **THEN** 服务端日志 MAY 记录事件名称与非敏感业务标识
- **AND** 服务端日志 MUST NOT 记录该事件的完整请求参数或返回内容

### Requirement: 复现细节仅在开发环境记录

为复现问题所需的细节信息 MUST 仅在 `NODE_ENV === 'development'` 时写入日志，包括：请求体与响应体、外部系统返回的文本、完整 URL（含查询参数）、业务配置对象、用户资料或身份声明。判断 MUST 使用 `process.env.NODE_ENV === 'development'` 白名单形式，MUST NOT 使用 `!== 'production'` 等黑名单形式。

#### Scenario: 开发环境输出复现细节
- **GIVEN** `NODE_ENV` 为 `development`
- **WHEN** 服务端调用外部服务失败
- **THEN** 服务端日志 MAY 输出外部服务的响应体与完整请求 URL

#### Scenario: NODE_ENV 未设置时不输出复现细节
- **GIVEN** `NODE_ENV` 未设置
- **WHEN** 服务端处理任意请求
- **THEN** 服务端日志 MUST NOT 输出请求体、响应体、完整 URL、业务配置或用户资料

### Requirement: 凭证不得写入非开发环境日志

凭证类信息——包括预签名 URL 及其签名查询参数、访问令牌、API 密钥、密码、`Authorization` 头、会话或回调 token——在 `NODE_ENV` 不等于 `development` 时 MUST NOT 以任何形式（原文、URL 编码、嵌入错误消息或对象序列化）写入服务端日志。

#### Scenario: 生成预签名 URL 时生产环境不记录 URL
- **GIVEN** `NODE_ENV` 为 `production`
- **WHEN** 服务端生成任意预签名 URL
- **THEN** 服务端日志 MUST NOT 包含该 URL 或其签名查询参数
- **AND** 服务端日志 MAY 记录对应的资源标识

#### Scenario: 外部服务回显凭证时生产环境不随错误泄漏
- **GIVEN** `NODE_ENV` 为 `production`，且外部服务的错误响应体回显了请求中的凭证
- **WHEN** 服务端记录该次调用失败
- **THEN** 服务端日志 MUST NOT 包含该响应体
