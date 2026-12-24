## 1. 上线前核对后端

- [x] 1.1 抽检 `GET /apps/categories/ai` 返回非空，确认后端存的分类值就是 `ai`；若不是，在 `utils/fetchCategoryApps.js` 的 `CATEGORY_API_LABEL_BY_SLUG` 中加 `ai` 的映射，公开 slug 仍为 `ai`

## 2. 货架词表

- [x] 2.1 `utils/categoryShelfPath.js`：`SHELF_SLUGS` 改为以 `ai` 开头并删除 `runtimes`（仍为 14 项）；`CATEGORY_LABELS` 新增 `ai: "AI Tools"` 并删除 `runtimes`
- [x] 2.2 `utils/categoryMeta.js`：`CATEGORY_ICONS` 新增 `ai: FiCpu` 并删除 `runtimes`；`TOP_CATEGORY_SLUGS` 不动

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
- [x] 4.5 首页 Top Categories 五张卡片与跳转不变

> 2026-12-24 按用户要求归档：
> - 4.3 未在线上打开弹窗（需以 Pack 所有者登录）。代码上 `AddAppsDialog` 的下拉取自 `CATEGORY_SLUGS = ["all", ...SHELF_SLUGS]`，实际顺序为 All、AI Tools、Browsers、Developer Tools…，与已在线上核对的 `/category` 标签同源。
> - 4.4 线上 `ai` 分类的 1101 个应用都只有 `ai` 一个分类，没有同时属于 `development` 的应用，无法按原步骤核对；该组合由 3.2、3.3 的单测覆盖。改用 `/apps/Anthropic.Claude` 核对：货架链接为 `/category/ai`，`BreadcrumbList` 货架级为 `AI Tools`，未输出 `applicationCategory`。
