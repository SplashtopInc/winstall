## 1. 数据与纯函数

- [x] 1.1 新增 `utils/homeAiSection.js`：导出 `AI_SECTION_LIMIT`（7）、`splitAiShowcase(apps)`（返回 `featured` 与最多 6 个 `others`，非数组或空数组时 `featured` 为 `null`）、`toggleSelectedApp(selectedApps, app)`
- [x] 1.2 新增 `test/homeAiSection.test.js`：覆盖拆分（7 条、1 条、空、非数组）与选择集增删（追加时补 `selectedVersion`，已选中时移除）

## 2. 首页读取

- [x] 2.1 `pages/index.js` 的 `getStaticProps` 在 `Promise.all` 中加入 `fetchCategoryApps({ slug: "ai", offset: 0, limit: AI_SECTION_LIMIT })`；失败时 `aiApps` 为空数组；构建期无 API 时 `aiApps` 也为空数组
- [x] 2.2 客户端补读（`buildTime`）同样读取 AI 货架并写入状态

## 3. 板块组件

- [x] 3.1 新增 `components/homeAiSection.js`：无应用时返回 `null`；左侧聚焦应用（AI pick 标签、图标、名称、发行方、描述、Select/Selected、Details），右侧 AI Tools 标题、Browse all（`/category/ai`）与最多 6 个可勾选应用
- [x] 3.2 新增 `styles/homeAiSection.module.scss`：左右分栏、窄视口上下排列、列表两列到一列、AI 明暗两套色调、勾选控件 hover/焦点/触控可见
- [x] 3.3 `pages/index.js` 在 Top Categories 与 Trending Apps 之间渲染该板块

## 4. 核对

- [x] 4.1 运行 `npm test` 全部通过
- [x] 4.2 打开首页：板块位于 Top Categories 与 Trending Apps 之间，聚焦为 AI 货架第一个应用，右侧最多 6 个；Top Categories 为原五张卡片
- [x] 4.3 Select 与列表勾选会改变安装选择集；Details 与应用名称进入详情；Browse all 进入 `/category/ai`
- [x] 4.4 深色模式与窄视口布局正常
