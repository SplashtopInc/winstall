## Why

后端新增了 `ai` 分类，分类页已经有 AI Tools 货架（见变更 `replace-runtimes-with-ai-category`）。但首页没有 AI 的入口，用户要先进 Apps 才能看到 AI 类应用。AI 是当前最受关注的应用类别，首页需要一个醒目、独立的展示位，而不是在 Top Categories 里占一张普通卡片。

## What Changes

- 首页在 Top Categories 与 Trending Apps 之间新增独占一行的 AI 板块（设计稿方案 C“聚焦”）。
- 板块左侧聚焦一个应用：AI 货架接口返回的第一条，展示图标、名称、发行方、描述，以及 Select（加入/移出安装选择集）与 Details（进入详情）两个操作。
- 板块右侧为标题 AI Tools、Browse all 链接（进入 `/category/ai`），以及接下来最多 6 个 AI 应用，每项可勾选、可进入详情。
- 数据来自 `GET /apps/categories/ai`（`limit` 7，接口顺序），与首页其它数据一起在生成或再验证时读取。读取失败或为空时整块不展示，不影响首页其它部分。
- Top Categories 保持现有五张卡片（Browsers、Developer Tools、Office、Communication、Utilities），不加 AI 卡片。

## Capabilities

### New Capabilities

- `home-ai-section`：首页 AI 聚焦板块的数据读取、隐藏规则、位置、聚焦应用与列表的展示和交互。

### Modified Capabilities

- （无）

## Impact

- 前端：`pages/index.js`（读取 AI 货架并渲染新板块）、新增 `components/homeAiSection.js`、`styles/homeAiSection.module.scss`、`utils/homeAiSection.js`。
- 请求：首页生成或再验证时多一次 `GET /apps/categories/ai`。
- 不改：Top Categories、分类页、Trending 板块、公开路径、分类列表 API。
- 依赖：后端 `ai` 分类有数据，否则板块不出现。
