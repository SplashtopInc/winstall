# Design

## Context

本次变更是文档整理与架构知识沉淀（动机见 [proposal.md](file:///Users/Liu/github/winstall/openspec/changes/reorganize-docs-and-specs/proposal.md)）。工程实际运行方式收敛为三种：
1. 本地开发：`npm run dev`
2. 测试服务器：`pm2`（配置位于 `ecosystem.config.js`，进程名 `winstall`）
3. 正式生产环境：`docker`（配置位于 `docker-compose.yml` 与 `Dockerfile`，容器名 `winstall-app`）

同时，`openspec/specs/` 下现有能力（如 `api-client-credentials`、`sw-cache-privacy`）尚缺少 `design.md`，而代理能力 `http-proxy` 也需要从 `docs/PROXY_IMPLEMENTATION.md` 中提炼出来。

## Goals / Non-Goals

**Goals:**
- 在 `docs/guide-maintenance.md` 中提供面向运维/开发者的中文速查手册，仅包含三种运行方式的日常启停、重启、日志、状态检查、更新与基础排障命令，不展开原理长文。
- 将 `RUNTIME_CONFIG.md`、`SERVICE_WORKER_GUIDE.md`、`PROXY_IMPLEMENTATION.md` 中仍有价值的设计细节分别沉淀为 OpenSpec 架构设计文档（归档时分别落位至对应能力的 `design.md`）。
- 清理根目录 `DEPLOYMENT.md` 及 `docs/` 下全部旧文档，消除过时、矛盾与非本仓内容。

**Non-Goals:**
- 不修改任何现有构建/部署脚本（`bin/reload.sh`、`runBuild.sh`、`podmanBuild.sh`、`podmanBuildx.sh`）或代码注释。
- 不修改任何应用代码或测试用例。

## Decisions

### 1. 维护手册命名与结构 (`docs/guide-maintenance.md`)
- **决策**：采用 `guide-` 前缀 + `kebab-case` 命名（`docs/guide-maintenance.md`），便于后续扩展其他 `guide-*` 手册。
- **内容边界**：只保留速查命令表与关键注意事项（如健康检查端点 `/api/health`、构建环境隔离、SW 异常时清理入口 `/clear-sw.html`），不收录服务器初始化（装 Docker/Node/Nginx/Certbot）和架构原理解释。
- **备选方案**：保留 `DEPLOYMENT.md` 并改为重定向说明。放弃原因：增加重复维护面，用户明确要求整理后直接删除。

### 2. 设计文档向 OpenSpec 沉淀的归属映射
为确保归档后架构设计准确落位于 `openspec/specs/<capability>/design.md`：
- **运行时配置设计（原 `RUNTIME_CONFIG.md`）** -> 写入 `openspec/specs/api-client-credentials/design.md`，记录 `_document.js` meta 注入、`runtimeConfig.js` 读取、SSR/ISR 预生成注意事项及 `STANDALONE_BUILD` 复制 `.env` 的边界。
- **Service Worker 缓存与隐私设计（原 `SERVICE_WORKER_GUIDE.md`）** -> 写入 `openspec/specs/sw-cache-privacy/design.md`，记录 Build ID 变更导致旧 SW 400 的根因、`filteredManifest` 预缓存过滤、`NetworkFirst` 策略、`hasUserCredentials` 优先 `NetworkOnly` 以及激活时清理 `cross-origin`/`apis` 历史缓存的机制。
- **双代理架构设计（原 `PROXY_IMPLEMENTATION.md`）** -> 写入 `openspec/specs/http-proxy/design.md`（随 `http-proxy` 新能力一并归档），记录以下核心技术决策：
  - `undici` `EnvHttpProxyAgent` + `setGlobalDispatcher()` 统一接管服务端 `fetch()`，并在 `pages/_app.js` 服务端首行同步加载，避免模块提前缓存原生 `fetch`。
  - `next-auth` 的 `openid-client` 依赖 Node.js 原生 `https` 模块不走 `undici`，因此单独通过 `tunnel.httpsOverHttp` 注入 `TwitterProvider({ httpOptions })`。

## Risks / Trade-offs

- **旧文档删除后历史排障过程不可见** → 过时排障文档（`FINAL_AUTH_SOLUTION.md` 等）本身包含错误中间结论，继续保留反而误导；有价值的最终架构已完整保留在 OpenSpec，且 Git 历史仍可追溯。
- **`docs/SERVICE_WORKER_GUIDE.md` 删除与现有 spec 冲突** → 已在本次变更的 `specs/sw-cache-privacy/spec.md` 中通过 `REMOVED Requirements` 同步解除该文件名约束。
