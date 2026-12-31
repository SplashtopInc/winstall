# Proposal

## Why

当前项目根目录的 `DEPLOYMENT.md` 与 `docs/` 下的 9 份文档存在命名不规范（未使用 `kebab-case`）、中英文混杂、内容过时或相互矛盾（例如早期的代理排障记录与最终实现不一致、包含非本仓的 Mongoose 迁移文档等）的问题。同时，工程实际仅保留三种运行方式（本地 `npm run dev`、测试服 `pm2`、生产环境 `docker`），需要一份精简的日常维护速查手册，并将仍有价值的架构设计细节沉淀到 OpenSpec 规范中。

## What Changes

- 新增维护速查手册 `docs/guide-maintenance.md`（中文、`kebab-case`、`guide-` 前缀），精简提供本地开发（`npm run dev`）、测试服务器（`pm2`）、生产环境（`docker`）的启停、重启、日志、状态检查与更新发布的速查命令（不修改任何现有脚本或代码注释）。
- 删除根目录 `DEPLOYMENT.md` 及 `docs/` 下原有的全部 9 份旧文档（包括历史排障文档、选型评估、样例数据及 `PACKSTATS_MIGRATION.md`）。
- 将有价值的架构设计细节收纳至 OpenSpec：
  - 将 `RUNTIME_CONFIG.md` 的运行时配置设计细节沉淀至 `openspec/specs/api-client-credentials/design.md`。
  - 将 `SERVICE_WORKER_GUIDE.md` 的 Serwist 缓存策略与隐私隔离设计细节沉淀至 `openspec/specs/sw-cache-privacy/design.md`，并更新 `sw-cache-privacy` 规范移除对 `docs/SERVICE_WORKER_GUIDE.md` 文件名的硬性约束。
  - 新增 `http-proxy` 能力规范与设计文档，收纳 `PROXY_IMPLEMENTATION.md` 中的双代理架构与 `NO_PROXY` 绕过机制。

## Capabilities

### New Capabilities

- `http-proxy`: 规范服务端通过环境变量统一启用 HTTP 代理的能力，涵盖 `undici` 全局 `EnvHttpProxyAgent` 与 `next-auth` 的 `tunnel` 代理适配以及 `NO_PROXY` 本地/内网绕过规则。

### Modified Capabilities

- `sw-cache-privacy`: 移除对 `docs/SERVICE_WORKER_GUIDE.md` 的文档路径约束，相关设计说明统一收归 OpenSpec 规范与设计文档维护。

## Impact

- 文档目录：`DEPLOYMENT.md`（删除）、`docs/`（仅保留 `docs/guide-maintenance.md`）。
- OpenSpec 规范：`openspec/specs/http-proxy/{spec.md,design.md}`（新增）、`openspec/specs/sw-cache-privacy/{spec.md,design.md}`（更新/新增）、`openspec/specs/api-client-credentials/design.md`（新增）。
- 业务代码、运行脚本与测试代码：**无任何改动**。
