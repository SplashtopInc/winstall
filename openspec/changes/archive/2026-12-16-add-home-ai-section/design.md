## Context

首页 `pages/index.js` 在 `getStaticProps` 里并行读取 `/apps`、App 周榜与 Pack 周榜，ISR 再验证。构建期没有 API 时返回 `buildTime: true`，由客户端在挂载后补读同一组数据。周榜读取失败只隐藏对应板块，不让整页失败。

分类货架已有 `utils/fetchCategoryApps.js`：请求 `GET /apps/categories/:id`，归一化信封，并按 `getIconBase()` 补全图标地址（服务端读 `WINSTALL_ICON_BASE`）。安装选择集通过 `SelectedContext` 共享，Trending Apps 在组件内自行增删。

视觉方案见 `.demo/home-ai-section.html` 方案 C。

## Goals / Non-Goals

**Goals:**

- AI 板块数据与首页其它数据同一时机读取，SSR 输出中直接包含 AI 应用，不在客户端二次请求导致布局跳动。
- 拆分与选择逻辑做成纯函数，可用 Node 原生测试覆盖。

**Non-Goals:**

- 运营后台手动指定聚焦应用。
- GTM 埋点（勾选沿用选择集现有行为，不新增事件）。
- 改动 Trending Apps 的选择实现。

## Decisions

### D1：复用 `fetchCategoryApps`，在首页数据读取中并行请求

**选择：** `getStaticProps` 与客户端补读都在现有 `Promise.all` 中加入 `fetchCategoryApps({ slug: "ai", offset: 0, limit: 7 })`。失败（返回 `error`）时 `aiApps` 为空数组，不进入首页的错误分支。

**理由：** 复用信封归一化与图标补全，和分类页 AI 货架拿到的数据形状一致。与首页其它数据同时读，ISR 一并缓存。

**备选：** 组件挂载后客户端请求。否决：首屏没有 AI 板块，加载后插入会推动下方板块。

### D2：聚焦应用取接口第一条

**选择：** `splitAiShowcase(apps)` 返回 `{ featured: apps[0], others: apps.slice(1, 7) }`。接口顺序即后端的欢迎度顺序。

**理由：** 不引入配置或后台。后端调整排序即可影响聚焦位。

**备选：** 前端写死一个应用 id。否决：应用被软删除或改名时会失效，需要额外兜底。

### D3：组件与样式

**选择：** 新增 `components/homeAiSection.js`、`styles/homeAiSection.module.scss`。图标用 `AppIcon`，标题图标用 `CATEGORY_ICONS.ai`（`FiCpu`），文案 `CATEGORY_LABELS.ai`。AI 洋红色调（明暗两套）以 CSS 变量定义在该模块内。勾选控件的样式与触控规则（`@media (hover: none)` 始终可见）对齐 Trending Apps。

**理由：** 新文件按 lowerCamelCase。名称与图标从分类元数据读取，分类页改名时首页跟随。

### D4：选择集增删抽成纯函数

**选择：** `utils/homeAiSection.js` 导出 `toggleSelectedApp(selectedApps, app)`：已选中则移除，否则追加并补 `selectedVersion`（取 `app.selectedVersion || app.latestVersion`），与 Trending Apps 现有逻辑一致。新板块使用它；Trending Apps 本次不改。

**理由：** 可测试，且与现有选择集数据形状保持一致。

## Risks / Trade-offs

- **[Risk] 后端 `ai` 分类暂无数据。** → 板块整体隐藏，首页与之前一致。
- **[Risk] 聚焦应用没有描述。** → 省略描述段落；聚焦位高度由右侧列表撑开，不会塌陷。
- **[Trade-off] 首页多一次 API 请求。** → 与其它请求并行，ISR 缓存，代价小。
- **[Trade-off] 聚焦应用无法人工指定。** → 见 D2，后续需要时再加配置。

## Migration Plan

随前端发布即生效，无数据迁移。回滚：从 `pages/index.js` 移除板块与请求即可。
