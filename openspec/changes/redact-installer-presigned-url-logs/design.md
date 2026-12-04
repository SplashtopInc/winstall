# Design

## Context

见 `proposal.md`。安装包生成链路涉及三个路由与一个工具模块：

| 位置 | 涉及的敏感/复现细节 | 现状日志 |
|---|---|---|
| `pages/api/installer.js` 缓存未命中分支 | 生成 PUT URL（900s），发给构建器（Jenkins 表单字段 `url_upload` 或直连构建器 JSON 的 `upload.upload_url`） | `console.log('[Installer] S3 PutPresignUrl:', uploadUrl)`，**无环境判断** |
| `pages/api/installer.js` webhook 失败分支 | Jenkins 响应体前 500 字符 | 拼入 `Error` 消息，由 catch 块 `console.error` 输出完整 error，**无环境判断** |
| `pages/api/installer.js` 缓存命中分支 | 生成 GET URL（3600s），返回客户端 | 不记录 URL |
| `pages/api/installer/status.js` 完成分支 | 生成 GET URL（3600s），返回客户端 | `console.log('[Installer] S3 GetPresignUrl:', JSON.stringify(downloadUrl))`，**无环境判断** |
| `pages/api/installer/callback.js` | 不涉及 | 仅记录 `taskId` 与时间戳 |
| `utils/s3Client.js` | 生成 URL 的函数本身 | 不记录 URL（仅记录初始化信息与自定义 endpoint） |

同一文件中已有按环境区分日志的先例，写法统一为 `process.env.NODE_ENV === 'development'`：`Config` 日志仅开发环境输出；`WebhookUrl` 开发环境输出完整 URL、其他环境只输出 hostname；`BuilderUrl` 仅开发环境输出。`pages/api/auth/[...nextauth].js` 的 OAuth profile / ID token 调试日志也仅在开发环境输出。

运行环境中 `NODE_ENV` 的取值：`next dev` 为 `development`；`next start`、`ecosystem.config.js`、`Dockerfile`、`docker-compose.yml` 均为 `production`；`node --test` 下默认未设置。

## Goals / Non-Goals

**Goals:**
- 确立服务端日志分级原则（`server-logging`），作为后续新增业务的规划依据。
- 非开发环境（包括 `NODE_ENV` 未设置）的任何日志输出中都不出现预签名 PUT/GET URL、其签名查询参数或 Jenkins 响应体。
- 非开发环境保留足以判断问题性质的证据：`taskId`（可推出对象键 `installers/<taskId>.exe`）、webhook 的 HTTP 状态码、`correlationId`。
- 开发环境保持现有完整日志，方便本地联调（MinIO 等）。
- 改动最小、零依赖、不改变任何 API 契约。

**Non-Goals:**
- 不改变预签名 URL 的生成方式、有效期或签名范围。
- 不处理缓存完整性（上传凭证可在有效期内覆盖共享对象、回调接口无鉴权等），另开变更评审。
- 不改变发送给 Jenkins / 直连构建器的参数。
- 不在本次修改 `utils/fetchWinstallAPI.js` 等安装包链路之外的现有日志。
- 不引入日志库或通用脱敏中间件。

## Decisions

### 决策 1: 日志分级原则沉淀为独立能力 `server-logging`
- **方案**: 新建 `server-logging` 规范，按信息类别划分：
  - **生产环境可记录（事件与证据）**: 事件名称、结果（成功/失败）、HTTP 状态码、错误类型/名称、`correlationId`、非敏感业务标识（如 `taskId`）、耗时、外部服务 hostname。
  - **仅开发环境（复现细节）**: 请求体/响应体、外部系统返回文本、完整 URL（含查询参数）、业务配置、用户资料或身份声明。
  - **凭证**（预签名 URL、token、密钥、`Authorization` 头等）: 非开发环境 MUST NOT 输出。
- **原因**: 本次泄漏的根因是各处代码自行判断日志粒度；把原则写入规范后，新业务在 proposal/design 阶段即可按此规划，评审也有统一依据。
- **替代方案**: 只在 `installer-error-sanitization` 中补充安装包相关需求：被拒绝，无法约束后续新增业务。

### 决策 2: 以 `NODE_ENV === 'development'` 白名单判断，而不是 `!== 'production'`
- **方案**（以 PUT URL 为例，GET URL 同理）:
  ```javascript
  if (process.env.NODE_ENV === 'development') {
      console.log('[Installer] S3 PutPresignUrl:', uploadUrl);
  } else {
      console.log('[Installer] S3 PutPresignUrl generated for TaskId:', taskId);
  }
  ```
- **原因**: 默认安全——`NODE_ENV` 未设置、拼写错误或为 `test`/`staging` 等值时都不会输出细节；与现有 `Config`/`WebhookUrl`/`BuilderUrl` 写法一致。
- **替代方案**:
  - `!== 'production'`：被拒绝，`NODE_ENV` 未设置或为其他值时仍会泄漏。
  - 完全删除 URL 日志：被拒绝，需保留开发环境调试能力。
  - 记录去掉查询串的 URL：被拒绝，信息量与 `taskId` 等价，但后续修改易误带签名参数。

### 决策 3: Jenkins webhook 失败时，生产环境错误消息只保留状态码
- **方案**:
  ```javascript
  if (!webhookResponse.ok) {
      const detail = process.env.NODE_ENV === 'development'
          ? `: ${(await webhookResponse.text()).slice(0, 500)}`
          : '';
      throw new Error(`Webhook request failed (${webhookResponse.status})${detail}`);
  }
  ```
- **原因**: 状态码足以判断问题性质（401/403 鉴权、404 地址或 Job 配置、5xx Jenkins 端故障）；响应体属于复现细节，且可能回显凭证。catch 块仍按 `installer-error-sanitization` 要求输出完整 error 对象与 `correlationId`，只是 error 消息本身不再携带响应体。
- **替代方案**: 对响应体做字符串替换脱敏（替换 `uploadUrl`、webhook token 及其 URL 编码形式）：被拒绝，只能覆盖已知字段、编码形式难以穷尽，且仍把复现细节带入生产日志，不符合决策 1。

### 决策 4: 非开发环境记录 `taskId`
- **原因**: `taskId` 已在同一请求的 `[Installer] TaskId (Hash):` 日志中出现，不新增暴露面；它不是读写 S3 的凭证，且可直接推出对象键。
- **说明**: `status.js` 中的 `taskId` 来自查询参数，但该日志位于 Redis 中已存在 `installer:task:<taskId>` 且值非 `'0'` 的分支之后，只有真实存在的任务哈希才能走到这里，不构成日志注入入口。

### 决策 5: `utils/s3Client.js` 不做改动
- **原因**: 已逐行确认该模块的三处日志（未配置提示、自定义 endpoint、初始化完成）均不包含预签名 URL；URL 生成函数不写日志。

### 决策 6: 不新增单元测试，日志由人工核验
- **方案**: 单元测试只覆盖接口契约（HTTP 状态码、响应体），不对日志输出做断言。本次改动不改变任何接口，因此不新增测试，仅执行 `npm test` 回归；日志效果由评审人在 `production` / `development` 两种环境下人工核验。
- **原因**: 日志文案属于实现细节，对其断言需要 mock S3 / Redis 内部状态并捕获 `console`，属于白盒过度测试，违反项目测试规范。
- **替代方案**:
  - 新增捕获 `console.log` / `console.error` 的日志断言测试：被拒绝，理由同上。
  - 拦截 `fetch` 断言发给构建器的上传 URL 未变：被拒绝，属于白盒交互测试；该契约由代码评审保证（本次不改动相关代码）。

## Risks / Trade-offs

- **[生产排查信息减少]** 运维无法再从日志直接拿到上传/下载 URL 或 Jenkins 响应体。
  - *Mitigation*: 日志保留 `taskId`、HTTP 状态码与 `correlationId`，可据此判断问题性质并在 S3 / Jenkins 侧定位；需要细节时在开发环境复现。
- **[修复范围有限]** 本次只消除日志这一泄漏面。PUT URL 仍作为构建参数发送给 Jenkins，且可在有效期内重复覆盖共享对象；回调接口无鉴权。
  - *Mitigation*: 列入 Non-Goals，另开缓存完整性变更处理。
- **[现有代码与新原则不一致]** `utils/fetchWinstallAPI.js` 在所有环境用 `console.error` 输出后端错误响应体（及请求 URL）。
  - *Mitigation*: 记录为后续跟进项，单独开变更按 `server-logging` 整改。
