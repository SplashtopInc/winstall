## Why

后端将新增 `ai` 分类，并移除与 `development` 高度重合的 `runtimes` 分类。前端货架词表需要同步：新增一个 AI 货架作为用户浏览 AI 类应用的入口，同时下线已无数据来源的 Runtimes 货架，避免出现空货架。

## What Changes

- 新增货架 `ai`，展示名为 `AI Tools`，公开地址为 `/category/ai`，文档标题为 `AI Tools - winstall`，标签图标沿用原 Runtimes 的 Feather `FiCpu`。
- `ai` 排在所有货架的第一个：分类页标签顺序为 `all`、`ai`、`browser`、…；Pack Add Apps 弹窗的分类下拉同序。
- **BREAKING** 从货架词表中移除 `runtimes`。旧地址按既有保底规则处理，不新增规则。
- 货架总数保持 14 个，标签总数保持 15 个（含 `all`）。
- 由于 App 详情的货架链接与面包屑按货架顺序取值，同时属于 `ai` 与其它货架的应用，其面包屑货架级将变为 `AI Tools`。`ai` 无法映射到 `applicationCategory`，结构化数据取下一个可映射货架。
- 首页 Top Categories 仍为五张卡片：AI Tools 放在第一张，去掉 Utilities，顺序为 `ai`、`browser`、`development`、`documents`、`communication`。

## Capabilities

### New Capabilities

- （无）

### Modified Capabilities

- `category-browse`：货架 slug 词表与标签顺序改为以 `ai` 开头并去掉 `runtimes`；首页五个入口改为以 `ai` 开头并去掉 `utilities`；补充 AI 货架的场景。
- `pack-add-apps`：Add Apps 弹窗分类下拉的 slug 与顺序同步改为以 `ai` 开头并去掉 `runtimes`。
- `breadcrumb-list`：补充同时属于 `ai` 与其它货架的应用，面包屑货架级取 `AI Tools` 的场景。
- `app-detail-structured-data`：不可映射货架的示例由 `runtimes` 改为 `ai`，并补充 `ai` 与可映射货架并存时取后者的场景。

## Impact

- 前端：`utils/categoryShelfPath.js`（`SHELF_SLUGS`、`CATEGORY_LABELS`）、`utils/categoryMeta.js`（`CATEGORY_ICONS`、`TOP_CATEGORY_SLUGS`）、`components/topCategories.js` 与 `styles/topCategories.module.scss`（AI 卡片底色）。分类页、`proxy.js`、Add Apps 弹窗、App 详情链接、面包屑与结构化数据都读这两份词表，无需单独改逻辑。
- 测试：`test/categoryShelfPath.test.js`、`test/appJsonLd.test.js` 中以 `runtimes` 为例的用例需改写。
- 后端依赖：`GET /apps/categories/ai` 需返回数据。建议上线顺序为后端先补 `ai` 数据，再发前端，最后后端移除 `runtimes` 数据；顺序颠倒时空货架展示空网格，不会出错。
- 不改：`/apps`、`/packs` 等公开路径，分类列表 API 形状，Express 页（`pages/express.js`、`data/categoryApps.json` 为独立静态数据）。
