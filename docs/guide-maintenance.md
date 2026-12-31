# 日常维护速查手册

本手册仅提供当前工程三种运行方式的日常运维命令速查。环境变量模板见 [`.env.example`](../.env.example)。

---

## 1. 本地开发（`npm run dev`）

| 操作 | 命令 | 说明 |
| :--- | :--- | :--- |
| 启动 | `npm run dev` | 清理本地 SW 产物并启动开发服务，默认端口 `3000` |
| 停止 | `Ctrl + C` | 终止前台进程 |
| 重启 | `Ctrl + C` 后重新 `npm run dev` | 修改 `.env` 或 `.env.local` 后需重启生效 |
| 单元测试 | `npm run test` | 运行 Node 原生单元测试 |

---

## 2. 测试服务器（`pm2`）

进程配置位于 [`ecosystem.config.js`](../ecosystem.config.js)（进程名 `winstall`，日志位于 `logs/out.log` 与 `logs/err.log`）。

| 操作 | 命令 | 说明 |
| :--- | :--- | :--- |
| 首次启动 | `npm run build && pm2 start ecosystem.config.js` | 构建并以后台进程启动 |
| 停止 | `pm2 stop winstall` | 停止服务进程 |
| 重启 | `pm2 restart winstall` | 重启服务（改环境变量需加 `--update-env`） |
| 查看状态 | `pm2 status` / `pm2 info winstall` | 查看运行状态与资源占用 |
| 查看日志 | `pm2 logs winstall --lines 100` | 仅看错误日志可加 `--err` |
| 清理日志 | `pm2 flush` | 清空历史日志文件 |
| 更新发布 | `git pull && npm install && npm run build && pm2 restart winstall` | 拉取代码、重新构建并重启 |
| 保存进程列表 | `pm2 save` | 配合 `pm2 startup` 保持开机自启 |

---

## 3. 正式生产环境（`docker`）

编排配置位于 [`docker-compose.yml`](../docker-compose.yml) 与 [`Dockerfile`](../Dockerfile)（服务名 `app`，容器名 `winstall-app`，环境变量读取根目录 `.env`）。

| 操作 | 命令 | 说明 |
| :--- | :--- | :--- |
| 启动 | `docker compose up -d` | 后台启动全部服务（需已存在外部网络 `winstall-network`） |
| 停止 | `docker compose down` | 停止并移除容器（保留数据卷） |
| 重启 | `docker compose restart app` | 仅重启 Web 应用容器 |
| 查看状态 | `docker compose ps` | 检查容器运行与 `healthy` 状态 |
| 资源监控 | `docker stats winstall-app` | 实时查看容器 CPU / 内存占用 |
| 查看日志 | `docker compose logs -f app` | 实时跟踪输出，历史排查可加 `--tail 100` |
| 进入容器 | `docker exec -it winstall-app sh` | 排查容器内运行时环境 |
| 更新发布 | `git pull && docker compose up -d --build` | 拉取代码、重建镜像并滚动重启 |
| 无缓存重建 | `docker compose build --no-cache` | 排查构建缓存异常时使用 |

---

## 4. 通用检查与排障速查

- **健康检查**：`curl -f http://localhost:3000/api/health`（返回 `200` 即正常）。
- **端口冲突**：`lsof -i :3000` 查看占用 `3000` 端口的进程。
- **配置注意**：服务地址（如 `WINSTALL_API_BASE`、`WINSTALL_PUBLIC_URL`）均在运行时读取，不要使用 `NEXT_PUBLIC_*`；本机构建若目录下存在 `.env`，其值会被带入预生成产物。
- **发布后静态资源 400**：若用户端因旧版本 Service Worker 缓存报错，引导访问 `/clear-sw.html` 注销旧缓存并刷新即可。
