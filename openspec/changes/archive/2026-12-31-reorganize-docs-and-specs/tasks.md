# Tasks

## 1. 创建维护速查手册

- [x] 1.1 创建 `docs/guide-maintenance.md`（中文、`kebab-case`），精简提供本地开发（`npm run dev`）、测试服务器（`pm2`）、生产环境（`docker`）三种运行方式的日常启停、重启、查看状态/日志、更新发布与常用排障命令（含 `/api/health` 与 `/clear-sw.html` 速查提示），确认命令与 `package.json`、`ecosystem.config.js`、`docker-compose.yml` 一致且未修改任何脚本或代码注释

## 2. 沉淀设计细节到 OpenSpec

- [x] 2.1 基于 `docs/RUNTIME_CONFIG.md` 撰写 `openspec/specs/api-client-credentials/design.md`（中文），确认涵盖运行时环境变量注入、`meta` 标签读取、SSR/ISR 首次访问与 `STANDALONE_BUILD` 边界说明
- [x] 2.2 基于 `docs/SERVICE_WORKER_GUIDE.md` 撰写 `openspec/specs/sw-cache-privacy/design.md`（中文），确认涵盖 Build ID 变更导致旧缓存 400 的根因、预缓存过滤、`NetworkFirst`、`hasUserCredentials` 优先 `NetworkOnly` 与激活清理机制
- [x] 2.3 基于 `docs/PROXY_IMPLEMENTATION.md` 撰写 `openspec/specs/http-proxy/design.md`（中文），确认涵盖 `undici` `EnvHttpProxyAgent` 全局加载顺序、`next-auth` `tunnel` 适配与 `NO_PROXY` 绕过机制

## 3. 清理旧文档并验证

- [x] 3.1 删除根目录 `DEPLOYMENT.md` 与 `docs/` 下原有的全部 9 份旧文档（`AUTHJS_V5_EVALUATION.md`、`FINAL_AUTH_SOLUTION.md`、`OAUTH2_FLOW_ANALYSIS.md`、`OAUTH_SESSION_SAMPLES.md`、`PACKSTATS_MIGRATION.md`、`PROXY_IMPLEMENTATION.md`、`RUNTIME_CONFIG.md`、`SERVICE_WORKER_GUIDE.md`、`TWITTER_AUTH_FIX.md`），确认 `docs/` 目录下仅保留 `guide-maintenance.md`
- [x] 3.2 运行 `npm run test` 与 `openspec validate --change "reorganize-docs-and-specs"`，确认单元测试通过且 OpenSpec 规范校验无错误

## Workflow follow-up

- 实施完成后执行 `/openspec-archive-change` 将 `reorganize-docs-and-specs` 归档，使 `http-proxy/spec.md`、`http-proxy/design.md` 与 `sw-cache-privacy/spec.md` 增量同步至主规范目录。
- 归档后确认 `openspec list --specs` 包含 `http-proxy` 且 `sw-cache-privacy` 已移除旧文档路径约束。
