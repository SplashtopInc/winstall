# Design

## Context

详见 `proposal.md` 的 Why。原现状：

1. `components/AppIcon.js` 把本地映射（`popularApps.json`、`categoryApps.json`、`localIconOverrides.json`）放在 API 图标之前，其后依次是成对的 `iconUrl` + `iconPng`、`icon` 为空时的字母占位、外链、按 `icon` 文件名拼接。
2. winstall-api 从不返回 `iconUrl` / `iconPng`，这两个字段全部由前端各处拼出。其中只有 `utils/fetchCategoryApps.js` 检查了基础地址非空。
3. `components/CategoryApp.js`（仅 `/express` 使用）硬编码渲染 `/assets/apps/${app.img}`，忽略了页面已拉取的 API 图标。
4. `components/PopularApps.js`、`components/PrettyApp.js` 与 `data/popularApps.json` 已无任何页面渲染，`PopularApps` 仅作为历史遗留文件存在，其 `popularApps.json` 只在 `AppIcon` 中被用来查找本地图标。
5. `utils/appJsonLd.js` 已经只用 API 图标，并带空值保护。

随着 `winstall-api` 同步上线图标 override 功能，前端不再需要保留过渡期本地静态图标兜底，可以直接一步到位完成收口与退役。

## Goals / Non-Goals

**Goals:**
- 全站（含 `/express`）统一按「API 图标 -> 字母/包装盒占位」解析；
- 页面图标的地址只在一处拼接；
- `WINSTALL_ICON_BASE` 未配置时不发出 `/icons/...` 请求；
- 彻底退役 `public/assets/apps/`、`localIconOverrides.json`、`popularApps.json` 及遗留组件 `PopularApps.js` / `PrettyApp.js`；
- 更新 `README.md`，不再引导社区提交静态图标或 `popularApps.json` PR。

**Non-Goals:**
- 不改变 `categoryApps.json` 作为 `/express` 分类与应用列表数据源的角色（仅移除其中的 `img` 字段）；
- 不在本仓库内实现后端图标抓取或 override 存储（由 `winstall-api` 同步部署提供）；
- 不改 `utils/appJsonLd.js`：结构化数据需要单个绝对地址，且已是 API 优先。

## Decisions

### 1. 只在 `AppIcon` 解析图标地址

- **决策**：`AppIcon` 只接收 `id`、`name`、`icon`。删除各页面、组件、工具里的 `iconUrl` / `iconPng` 拼接和属性透传。
- **原因**：副本之间已经不一致（是否检查空值）。只要外部拼接还在，空值保护就放不到一个能生效的位置。服务端渲染与浏览器水合使用同一组件、同一环境变量，地址一致。
- **备选**：保留外部拼接，在每一处都加空值检查。改动同样多，且以后仍会漂移，已否决。
- 原始 `icon` 本来就在这些数据对象上，删除拼接不需要改请求或 props。

### 2. 解析规则抽成纯函数（无本地兜底分支）

- **决策**：新增纯函数 `resolveAppIconSources`，输入 `{ icon }` 与 `{ iconBase }`，输出按优先级排列的候选图片列表（最多 1 项：`{ src }` 或 `{ webp, png }`）。基础地址去掉末尾斜杠；`icon` 为空或基础地址为空时返回空数组。
- **原因**：项目用 Node 原生测试框架，不渲染 React 组件；纯函数可以直接覆盖外链、文件名拼接、末尾斜杠、空值和基础地址缺失各分支。
- **调整说明**：因一步到位退役本地静态图，纯函数不再接收 `localImg` 参数，也不再产出 `/assets/apps/...` 候选。

### 3. 加载失败与空值占位

- **决策**：候选列表为空时，若 `icon` 去空白后为空则显示单字母占位（`app-letter-icons`），若 `icon` 非空（即 `WINSTALL_ICON_BASE` 未配置）则显示 `/generic-app-icon.svg`。图片加载失败触发 `onError` 时直接切换为 `/generic-app-icon.svg`，不显示字母。组件实例被复用且应用变化时，通过 `key` 重置失败状态。
- **原因**：区分「目录没有图标（字母）」与「目录给了图标但当前无法画出（包装盒）」。

### 4. `/express` 复用 `AppIcon` 与保留 `categoryApps.json` 清单

- **决策**：`CategoryApp.js` 改用 `<AppIcon id={app._id} name={app.name} icon={app.icon} />`。`data/categoryApps.json` 移除每条记录的 `img` 字段，保留分类键与 `_id`、`name`；同时清理 `pages/express.js`（`img: entry.img`）与 `utils/ensureAppBasics.js`（`img: app.img`）中残留的 `img` 字段透传。
- **原因**：`/express` 页面仍依赖 `categoryApps.json` 决定展示哪些分类和热门应用；在 `getStaticProps` 正常拉取 API 数据后会获得 `icon` 字段，构建期未配置 API 地址或单条取数失败时 `icon` 为空，自然显示单字母占位直至 ISR 刷新。

### 5. 彻底退役本地图标、覆盖映射与遗留组件

- **决策**：删除 `public/assets/apps/` 全部图片（含 `fallback/`）、`data/localIconOverrides.json`、`data/popularApps.json`、`components/PopularApps.js`、`components/PrettyApp.js`、`styles/prettyApp.module.scss`、`ctx/PopularContext.js`，并从 `pages/_app.js` 移除 `PopularContext.Provider`；同时删除无引用的 `utils/resolveAppIconSampleUrl.js`。
- **原因**：上述资源和代码仅服务于本地静态图标或已下线的 `PopularApps` 区块，与 `winstall-api` 的 override 能力重复。

### 6. 图标服务地址只在运行时读取

- **决策**：`WINSTALL_ICON_BASE` 只通过 `getIconBase()` 在渲染时读取（服务端读环境变量，浏览器读 `winstall-icon-base` meta）。不使用 `NEXT_PUBLIC_*`，页面 props 中不保存拼好的图标地址。
- **原因**：镜像由 CI 构建，构建时不知道任何部署地址。约定与 `api-client-credentials` 的 API 地址一致。
- **已知限制**：部署后第一次请求拿到的是构建时的预生成页面，meta 为空，且浏览器在该次会话内缓存空值，整页刷新后恢复。这是现有行为，本变更下表现为包装盒或字母占位，不请求 `/icons/`。改变它需要调整页面生成方式，不在本变更范围。

## Risks / Trade-offs

- **[Risk] 生产 API 缺失或错抓图标失去本地兜底**：退役 `public/assets/apps/` 后，若 API 某应用 `icon` 为空或为通用官网 favicon（如早期核查出的微软四色方块、Apple 通用图标、低分辨率 16x16 图标等），前端会直接展示 API 图标或字母/包装盒占位 → 部署前已导出按 `appId` 命名的 131 组图标清单并核查 `api.winstall.app`，需先在 `winstall-api` 通过 override 功能补齐/修正后，与本变更同步发布。
- **[Risk] 服务端 HTML 里的图片在水合前就加载失败**，`onError` 可能收不到 → 在浏览器中用返回 404 的图标核对一次首屏降级。
- **[Risk] `/express` 原有样式针对内联 `<picture>`**，换成 `AppIcon` 后尺寸可能变化 → 在 `styles/categoryApp.module.scss` 为 `picture, img, > span` 对齐 `32px x 32px` 并在浏览器核对布局。

## Migration Plan

1. **前端发布**：所有页面直接由 `AppIcon` 请求 API 图标，本地静态图标与覆盖清单彻底移除。
2. **回滚**：如遇严重异常，还原提交即可恢复旧逻辑与静态图标资源。
