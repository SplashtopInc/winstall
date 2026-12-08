## 1. 上线前核对后端

- [ ] 1.1 抽检 `GET /apps/categories/ai` 返回非空，确认后端存的分类值就是 `ai`；若不是，在 `utils/fetchCategoryApps.js` 的 `CATEGORY_API_LABEL_BY_SLUG` 中加 `ai` 的映射，公开 slug 仍为 `ai`

## 2. 货架词表

- [x] 2.1 `utils/categoryShelfPath.js`：`SHELF_SLUGS` 改为以 `ai` 开头并删除 `runtimes`（仍为 14 项）；`CATEGORY_LABELS` 新增 `ai: "AI Tools"` 并删除 `runtimes`
- [x] 2.2 `utils/categoryMeta.js`：`CATEGORY_ICONS` 新增 `ai: FiCpu` 并删除 `runtimes`；`TOP_CATEGORY_SLUGS` 不动

## 2A. 首页入口

- [x] 2A.1 `utils/categoryMeta.js`：`TOP_CATEGORY_SLUGS` 改为 `ai`、`browser`、`development`、`documents`、`communication`
- [x] 2A.2 `components/topCategories.js` 与 `styles/topCategories.module.scss`：新增 AI 卡片的明暗两套底色，删掉 Utilities 底色

## 3. 测试

- [x] 3.1 `test/categoryShelfPath.test.js`：断言 `SHELF_SLUGS[0]` 为 `ai`、`categoryDocumentTitle("ai")` 为 `AI Tools - winstall`；把 `detailShelfSlugs` 用例中的 `runtimes` 改成 `ai`，并断言 `["development", "ai"]` 返回 `["ai", "development"]`
- [x] 3.2 `test/appJsonLd.test.js`：不可映射用例改用 `categories: ["ai"]`；新增 `["ai", "development"]` 得到 `DeveloperApplication` 的用例
- [x] 3.3 `test/breadcrumbJsonLd.test.js`：新增 `["ai", "development"]` 的货架级为 `AI Tools` 与 `/category/ai` 的用例
- [x] 3.4 运行 `npm test` 全部通过

## 4. 核对

- [x] 4.1 打开 `/category`，标签依次为 All、AI Tools、Browsers…，AI Tools 显示芯片图标
- [x] 4.2 打开 `/category/ai`，ai 标签激活，标题为 `AI Tools - winstall`，canonical 为 `/category/ai`，主导航 Apps 为选中态
- [ ] 4.3 打开任一 Pack 详情的 Add Apps 弹窗，分类下拉为 All、AI Tools、Browsers…
- [ ] 4.4 打开一个同时属于 `ai` 与 `development` 的应用详情，确认货架链接首项为 AI Tools，`BreadcrumbList` 货架级为 `AI Tools`，`applicationCategory` 为 `DeveloperApplication`
- [ ] 4.5 首页 Top Categories 依次为 AI Tools、Browsers、Developer Tools、Office、Communication，点 AI Tools 进入 `/category/ai` 且 ai 标签激活
