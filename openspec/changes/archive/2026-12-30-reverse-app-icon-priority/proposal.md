# Proposal

## Why

当前前端应用（`/apps`、`/packs`、`/express`、详情页等）展示应用图标时，会优先读取仓库内的 `public/assets/apps/` 静态图标（由 `popularApps.json` / `categoryApps.json` / `localIconOverrides.json` 映射），其次才使用 API Server 的图标。即使后端已经从上游 winget-pkgs manifest（`Icons`）或 `packageUrl` favicon 抓取到更新的图标，前端仍长期展示本地旧图；部分开发者也误以为需要向本仓库提交 PR 来补充图标。

同时，winstall-api 只返回图标文件名（`icon`，如 `Google.Chrome.png`），完整地址由前端自行拼接。这套拼接公式在 11 个页面、组件和工具文件里各复制了一份（生成 `iconUrl` / `iconPng`），`AppIcon` 内部又有一份。这些副本大多不检查 `WINSTALL_ICON_BASE` 是否为空，且 `iconUrl` / `iconPng` 的优先级高于 `AppIcon` 自己的拼接，只在 `AppIcon` 里加空值保护会被绕过。

随着 `winstall-api` 同步规划并上线图标覆盖（override icon URL）能力，人工指定的图标源由 API 统一托管且不会被每周定时抓取任务覆盖，前端不再需要保留本地静态图标与覆盖映射作为过渡兜底。因此本变更采用**一步到位**方案：图标地址只在 `AppIcon` 一处按运行时配置解析，全面使用 API 图标并彻底退役前端静态应用图标与本地覆盖逻辑，同时更新社区贡献说明。

## What Changes

- `AppIcon` 成为全站图标地址的唯一解析入口，只接收 `id`、`name`、`icon`。删除各处对 `iconUrl` / `iconPng` 的拼接与透传。
- 简化解析规则：
  1. API 图标：外链 `icon`（`http...`），或在 `WINSTALL_ICON_BASE` 非空时由 `icon` 文件名拼接的图标服务地址；
  2. 占位展示：当 `icon` 为空时按 `app-letter-icons` 规范展示单字母占位；当 `icon` 非空但 `WINSTALL_ICON_BASE` 未配置或图片加载失败时展示通用包装盒（`/generic-app-icon.svg`）。
- `/express` 的分类应用卡片（`components/CategoryApp.js`）移除硬编码的 `/assets/apps/` `<picture>`，改用 `AppIcon`；`data/categoryApps.json` 仅保留 `/express` 所需的分类与 `_id` / `name` 清单，移除 `img` 字段。
- 彻底退役并删除前端本地静态图标与遗留清单/组件：
  - 删除 `public/assets/apps/` 全部静态应用图标（含 `fallback/`）
  - 删除 `data/localIconOverrides.json`
  - 删除 `data/popularApps.json` 及已无页面引用的遗留组件 `components/PopularApps.js`、`components/PrettyApp.js`、`ctx/PopularContext.js`（并移除 `pages/_app.js` 中对应 Provider）
  - 删除无任何引用的 `utils/resolveAppIconSampleUrl.js`
- 更新 `README.md`，移除提交静态图标与 `popularApps.json` 的引导，说明应用图标由上游 winget-pkgs manifest `Icons` 或 `packageUrl` favicon 提供。

## Capabilities

### New Capabilities
- `app-icon-resolution`: 定义全站应用图标的单一解析规则、`WINSTALL_ICON_BASE` 缺失时的行为及浏览器端加载失败的占位降级。

### Modified Capabilities
- `app-letter-icons`: 移除已退役的本地精选图、图标覆盖及成对 `iconUrl` / `iconPng` 条件，改为只依据 `icon` 字段。

## Impact

- 图标解析：`components/AppIcon.js`、`components/CategoryApp.js`、`styles/categoryApp.module.scss`、新增解析纯函数及单测
- 删除拼接与透传：`pages/apps.js`、`pages/express.js`、`pages/my/favorites.js`、`pages/packs/index.js`、`pages/packs/[id].js`、`utils/fetchCategoryApps.js`、`components/Search.js`、`components/TrySearching.js`、`components/RelatedApps.js`、`components/MoreByPublisher.js`、`components/AddAppsDialog.js` 及所有向 `AppIcon` 传 `iconUrl` / `iconPng` 的组件（含 `PackPreview.js`）
- 退役清理：`public/assets/apps/`、`data/localIconOverrides.json`、`data/popularApps.json`、`data/categoryApps.json`（移除 `img`）、`components/PopularApps.js`、`components/PrettyApp.js`、`ctx/PopularContext.js`、`pages/_app.js`、`utils/resolveAppIconSampleUrl.js`
- 文档：`README.md`
- 协同部署依赖：需与 `winstall-api` 的图标 override 功能同步上线，并将本地已核查出的缺失/低质/错误应用图标预先配置到 API 端。
