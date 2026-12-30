# Tasks

## 1. 单一解析入口

- [x] 1.1 简化 `utils/appIconSources.js` 纯函数及 `test/appIconSources.test.js` 单测：移除 `localImg` 参数与本地兜底分支，覆盖文件名拼接、基础地址末尾斜杠、外链、`icon` 为空、基础地址为空；`npm test` 通过
- [x] 1.2 更新 `components/AppIcon.js`：移除 `popularApps.json`、`categoryApps.json`、`localIconOverrides.json` 引用与 `findLocalImg`，仅接收 `id`、`name`、`icon`，加载失败或无基础地址时直接降级到通用包装盒，应用变化时重置失败状态；`npm test` 通过
- [x] 1.3 删除 `iconUrl` / `iconPng` 拼接：`pages/apps.js`、`pages/express.js`、`pages/my/favorites.js`、`pages/packs/index.js`、`pages/packs/[id].js`、`utils/fetchCategoryApps.js`、`components/Search.js`、`components/TrySearching.js`、`components/RelatedApps.js`、`components/MoreByPublisher.js`、`components/AddAppsDialog.js`（若 `render-related-apps` 已合并，`RelatedApps.js` 无需处理）
- [x] 1.4 删除各组件向 `AppIcon` 透传的 `iconUrl` / `iconPng`（含 `PackPreview.js` 的字段映射）；确认 `grep -rnE "iconPng|iconUrl\b" components pages utils` 只剩与本变更无关的局部命名（`appJsonLd.js` 的函数名）
- [x] 1.5 删除 `utils/resolveAppIconSampleUrl.js`，确认没有引用

## 2. `/express` 统一、退役本地图标与文档更新

- [x] 2.1 `components/CategoryApp.js` 移除硬编码 `<picture>`，改用 `AppIcon`，按需调整 `styles/categoryApp.module.scss`
- [x] 2.2 退役本地静态图标与覆盖清单：删除 `public/assets/apps/`（含 `fallback/`，以及此前补齐的 5 个 `splashtop*.png`）、`data/localIconOverrides.json`、`data/popularApps.json`，移除 `data/categoryApps.json` 中的 `img` 字段，并清理 `pages/express.js` 与 `utils/ensureAppBasics.js` 中残留的 `img` 字段透传
- [x] 2.3 清理遗留死代码：删除 `components/PopularApps.js`、`components/PrettyApp.js`、`styles/prettyApp.module.scss`、`ctx/PopularContext.js`，并移除 `pages/_app.js` 中对应的 `PopularContext` 引用与 Provider
- [x] 2.4 更新 `README.md`：移除 `Popular apps` 中提交 `popularApps.json` 与静态图标的 PR 引导，说明应用图标来自上游 winget-pkgs manifest `Icons` 或 `packageUrl` favicon

## 3. 集成验证

- [x] 3.1 运行 `npm test` 与 `npm run build`，全部通过
- [x] 3.2 浏览器核对：`/apps`、`/express`、`/packs/:id`、详情页、搜索弹窗全部展示 API 图标且无 `/assets/apps/` 请求；`/express` 布局无变化；让一个 API 图标返回 404，首屏与站内跳转两种情况下都降级到通用包装盒
- [x] 3.3 以空的 `WINSTALL_ICON_BASE` 启动，确认没有 `/icons/` 请求，有 `icon` 的应用显示通用包装盒，无 `icon` 的应用显示单字母占位
- [x] 3.4 模拟 CI 部署：移开 `.env` 后构建（不带任何地址变量），启动时再注入 `WINSTALL_API_BASE` 与 `WINSTALL_ICON_BASE`；对 `/apps`、`/express` 和首页请求两次，确认重新生成后的 `winstall-icon-base` meta 为注入值且图标从该地址加载

## Workflow follow-up

- 归档时同步更新 `openspec/specs/app-letter-icons/design.md` 中关于本地精选图、override 与 `iconUrl` / `iconPng` 的描述。
- 归档时同步更新 `openspec/specs/home-trending/design.md` 中关于 `data/popularApps.json` 仍供 `AppIcon` 本地精选图使用的过时描述。
