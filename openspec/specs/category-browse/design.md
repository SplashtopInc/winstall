## Context

约束见仓库根目录 `AGENTS.md` 与 `openspec/config.yaml`。需求见同目录 `spec.md`。

本仓现有 React 组件多为 PascalCase（如 `SingleApp.js`、`Nav.js`）。本能力新增文件按 `AGENTS.md` 使用 lowerCamelCase，不重命名旧文件。分类页是 `pages/category/[[...slug]].js`：裸路径 `/category` 为 All，货架为 `/category/<slug>`。调用的后端资源为复数 kebab-case：`GET /apps/categories/:id`。

## Goals / Non-Goals

**Goals:**

- 新增标识符符合 lowerCamelCase / `UPPER_SNAKE_CASE`；请求路径为 `/apps/categories/:id`。
- `/category` 用 `all` 加 14 个分类 slug；`all` 打全量 `GET /apps`，其余打分类信封；tabs + Load more + 目录 `SingleApp`。
- 主导航 Apps 指向该页，不改 `/apps`。
- 分类网格与 `/apps` 无查询目录一样，只在第 1 个应用后插入一格 `DonateCard`；`/apps` 搜索结果不插入广告。没有广告时不留空格。货架广告内边距与紧凑应用卡一致。

**Non-Goals:**

- 分类发现接口、`others`、`social_media`、Express。
- 客户端排序、页内搜索、替换 `/apps?q=`。
- 为符合 AGENTS 而重命名既有 PascalCase 组件。
- 不改 `data/ads.json`、`pickAd` 的会话粘性或 `utm` 规则；不改首页轮播、Pack 列表、App 详情；不把广告改成横跨整行。

## Decisions

### 1. 可选 catch-all，不改 `pages/apps.js`

**选择：** Next 页 `pages/category/[[...slug]].js` 同时服务 `/category` 与 `/category/<slug>`。无段为 All。一段且属于 14 个货架时为该货架。`all`、无法识别的一段或多于一段时，永久重定向到 `/category`。`getStaticPaths` 预生成裸路径和 14 个货架。

**理由：** 标签切换留在同一个页面组件里。`/category` 与 `pages/category/` 目录不能并存。搜索、发行商、OpenSearch 留在 `/apps`。

**备选：** 占用 `/apps` — 已否决。查询参数 `?category=` — 已由路径取代，因为页面路径统计拆不开货架。`index.js` 加 `[slug].js` — 否决：切货架会卸载页面。

### 2. 固定 slug 与展示名

**选择：** 货架 slug 与展示名放在不引用图标的 `utils/categoryShelfPath.js`。`categoryMeta.js` 的 `CATEGORY_SLUGS` 为 `all` 加上这 14 个 slug，并再导出 `CATEGORY_LABELS`。展示名如 `development` → Developer Tools，`browser` → Browsers。`all` 请求 `GET /apps`；其余请求 `GET /apps/categories/${encodeURIComponent(slug)}`。文档标题与路径由 `categoryDocumentTitle`、`categoryPagePath` 给出。

**理由：** 接口对 `categories` 数组精确匹配。配置与页面不能各写一份 slug，而 `categoryMeta.js` 依赖图标，不能被重定向入口直接加载。

**备选：** 动态 `model.categories` — 推迟。

### 3. 分页为 Load more，首屏 59、其后 60

**选择：** 首次 `offset=0&limit=59`。Load more 的 `limit` 为 60，并用响应里的 `offset`、`limit`、`data.length` 算下一 `offset`。URL 不写 offset，货架写在路径上。`shown.length >= total` 时隐藏 Load more。`/apps` 目录同一组页大小。

**理由：** 首屏 59 个应用加 1 格广告是 60 格，能被 4、3、2 整除。其后不再插广告，每批 60 也是这些列数的倍数，累计行数仍然排满。

**备选：** 首屏和 Load more 都用 56。否决：加上 1 格广告后是 57 格，四列网格最后一行只剩 1 格。

### 4. 卡片复用既有 `SingleApp`

**选择：** 复用 `components/SingleApp.js`（不复制、不新建 PascalCase 卡片）。`showSelectCheckbox`，选择集与站点其余列表相同。网格样式为 `styles/categoryPage.module.scss`（四列，1280px 起自适应），对齐 `apps.module.scss` 的 store 列表密度。卡片在网格单元格内占满宽度。

**理由：** 产品要目录列表卡，不要 Express `CategoryApp`。不重命名 `SingleApp`。

### 5. 取数 helper

**选择：** `utils/fetchCategoryApps.js` 导出 `fetchCategoryApps({ slug, offset, limit })`，内部走 `fetchWinstallAPI`。客户端在分类变化后请求，不按 Express 方式 ISR 逐 id 补全。信封归一化与 `pages/apps.js` 相同（优先 `data`）。图标基址使用既有 `getIconBase()` 转换逻辑。

**理由：** 分类总量会大于精选 JSON；避免详情风暴。

### 6. 标签组件

**选择：** `components/categoryTabs.js` + 同名 scss：收起态按容器宽度铺满一行，溢出才出现 More/Less；标签左侧用 `CATEGORY_ICONS` 的 Feather 描边图标，与首页 Top Categories 共用。

**理由：** 与页面数据获取分离；文件名 lowerCamelCase。

### 7. 导航选中

**选择：** `components/Nav.js`：主链 Apps 的 `href="/category"`。地址为 `/category` 或以 `/category/` 开头时 selected。搜索框后不放置侧栏 Apps。不把 Nav 重命名为 `nav.js`。

### 8. 首页五个常用分类

**选择：** `utils/categoryMeta.js` 持有 `CATEGORY_SLUGS` / `CATEGORY_LABELS` / `TOP_CATEGORY_SLUGS`。首页 `components/topCategories.js` 在轮播与 Trending Apps 之间展示 Top Categories 五张卡片（图标与分类名同一行），链到 `/category/<slug>`。五个 slug 为分类页 `all` 之后的前五个，保证落地时标签在收起态可见。板块无副标题。卡片底色按分类用不同色相淡洗，避免五张同色。

**理由：** 深链就是货架路径，不拉分类发现接口；横向一行更紧，色相区分扫读；图标仍用 Feather 描边。

### 9. 货架广告只跟在第一个应用后面

**选择：** 对 `apps.map` 的 `index` 判断 `index === 0`，广告渲染在该应用的外层 `<li>` 之后。Load more 只追加应用，不再插广告。换分类替换数组后，仍只跟在新列表第 1 个应用后面。位置写成常量 `SHELF_AD_INDEX`（值为 0）。`/apps` 无查询目录用同一个下标；`/apps` 搜索与发行商结果不插入广告，这两路首屏 `limit` 为 60。货架广告（`.shelf`）内边距与紧凑应用卡相同：16px，视口不超过 690px 时 10px。

**理由：** 只占第一个应用后面的一格，避免同一条创意在列表里重复出现。内边距对齐后，广告格和应用格的内容边距一致。

**备选：** 继续 `index % 15 === 0`。否决：满批会插入 4 张相同广告。

### 10. 没有广告就不挂格子

**选择：** 分类页用一次 `useRandomAd("apps-list")`。返回 null 时不渲染广告格。返回广告后，仅在 `index === 0` 渲染一个 `<li>`，格内复用 `DonateCard`（`addMargin=""`，`placement="apps-list"`）。`DonateCard` 若仍内部再选一次，会话键相同，创意一致。

**理由：** `DonateCard` 在效果运行前返回 null。外层若无条件包 `<li>`，空 `<li>` 仍占一格，满批不再是 60 格。

**备选：** 无条件插入 `<li><DonateCard /></li>`。否决：首屏与无启用广告时会空出格子。

### 11. 广告格拉满单元格

**选择：** 在 `styles/categoryPage.module.scss` 让广告格与应用格一样成为网格项，内容宽高 100%。不新增广告组件文件。

**理由：** 分类网格靠 `> li` 拉伸子项；广告必须是并列的 `<li>`，而不是塞进应用卡内部。

### 12. 已知旧查询由 proxy 改到路径

**选择：** `proxy.js` 只匹配 `/category`。`category` 为 14 个货架之一时 308 到 `/category/<slug>` 并删除该参数；值为 `all` 时 308 到 `/category` 并删除该参数。其它查询参数保留。无法识别的值不重定向，页面忽略它并显示 All。页面不再写回 `category` 查询。

**理由：** Next 16 的 `redirects` 会把原查询带到目标地址，空的 `category=` 也清不掉。客户端导航不经过 proxy，所以站内链接直接写路径。

**备选：** `next.config.js` 的 `redirects()`。否决：清不掉 `category`。

### 13. 文档标题跟货架走

**选择：** All 的文档标题保持 `Apps by Category - winstall`。其它货架为 `{展示名} - winstall`。`MetaTags` 的 `title` 与 `path` 使用同一组结果，canonical 不带查询。页面上不增加分类标题。

**理由：** 同一字符串进入文档标题、Open Graph 与 Twitter。路径已经能区分货架，不改 `page_loaded` 的推送方式。

## Risks / Trade-offs

- **[Risk] 库内标签是 `Developer Tools` 而 Web 传 `development` → 空列表。** 缓解：抽检 `GET /apps/categories/browser`；若生产是展示名，只在 helper 内做 slug→label 映射，URL slug 不变。
- **[Risk] `/apps` 不再有主导航直达入口。** 接受；搜索仍进入目录。
- **[Risk] 接口截断 limit。** 用响应 `limit`/`offset` 算下一页，不用写死的页大小去加 offset。
- **[新增 lowerCamelCase 与旧 PascalCase 并存]** 仅约束本能力新文件。
- **[广告在客户端选出后才插入，网格会后移]** 与 `/apps` 相同；不在服务端随机，以保住会话粘性。
- **[同一会话只展示一条创意]** 接受；沿用现有挑选。
- **[308 会被浏览器缓存]** 接受。回滚后，缓存过该重定向的客户端仍会跳到路径，直到缓存过期。
- **[未知的 `?category=` 留在地址栏]** 接受。不为无法识别的值写重定向；页面显示 All。

## Migration Plan

- 只发 Web。回滚：撤主导航项并删除 `/category` 相关新文件；去掉分类网格中的广告格。
- `/apps` 与 Express 仍可浏览。

---

## 新增 AI 货架并下线 Runtimes（replace-runtimes-with-ai-category，2026-12-24）

以下内容来自变更 `2026-12-24-replace-runtimes-with-ai-category`：货架词表新增 `ai` 并置于首位，删除 `runtimes`。与上文冲突时以本节为准。

### Context

货架词表只有一处来源：`utils/categoryShelfPath.js` 的 `SHELF_SLUGS` 与 `CATEGORY_LABELS`。图标在 `utils/categoryMeta.js` 的 `CATEGORY_ICONS`。以下消费方都从这里读：

```
SHELF_SLUGS / CATEGORY_LABELS / CATEGORY_ICONS
   ├─▶ pages/category/[[...slug]].js   标签顺序、getStaticPaths、无法识别路径的 308
   ├─▶ proxy.js                         旧 ?category= 查询的 308
   ├─▶ components/AddAppsDialog.js      Pack 弹窗分类下拉
   └─▶ detailShelfSlugs()               App 详情货架链接、BreadcrumbList、applicationCategory
```

`detailShelfSlugs()` 按 `SHELF_SLUGS` 顺序返回货架，面包屑取第一项，结构化数据取第一个可映射项。所以货架顺序同时决定标签顺序和详情页的“主货架”。

无法识别的 `/category/<x>` 由 `getStaticProps` 在 `fallback: "blocking"` 下返回 `permanent: true` 重定向到 `/category`。无法识别的 `?category=<x>` 由 `proxy.js` 放行，页面显示 All。

### Goals / Non-Goals

**Goals:**

- 只改词表与图标两处数据，所有消费方自动跟随，不在消费方写 `ai` 或 `runtimes` 特例。
- `runtimes` 退役完全走既有保底路径，不新增重定向规则。

**Non-Goals:**

- 首页的 AI 展示（见变更 `add-home-ai-section`）。`TOP_CATEGORY_SLUGS` 不动。
- Express 页的静态分类数据。
- 为 `runtimes` 做别名或专门验证。

### Decisions

### D1：`ai` 放在 `SHELF_SLUGS` 第一位

**选择：** `SHELF_SLUGS` 改为 `ai`、`browser`、`development`、…、`screenshots`，共 14 项。`CATEGORY_SLUGS` 随之为 `all`、`ai`、…。

**理由：** AI 是新的重点分类，放在第一位可以保证它在收起状态的标签行里可见。

**连带影响：** 同时属于 `ai` 与其它货架的应用（如 AI 编辑器同时属于 `development`），其详情页货架链接首项与面包屑货架级都会变成 `AI Tools`。接受这个变化：AI 是更具体的归类。`applicationCategory` 不受影响，因为 `ai` 不可映射，会取下一个可映射货架。

**备选：** 拆出独立的“详情主货架优先级”列表，让面包屑仍优先 `development`。否决：会出现两份顺序要同步维护，而且目前没有不想要这个结果的理由。

### D2：`runtimes` 只从词表删除

**选择：** 从 `SHELF_SLUGS`、`CATEGORY_LABELS`、`CATEGORY_ICONS` 删除 `runtimes`，不加别名或专门的重定向。旧地址走既有的无法识别保底。

### D3：AI 图标复用 `FiCpu`

**选择：** `CATEGORY_ICONS.ai = FiCpu`，即原 Runtimes 的图标。

**理由：** 仍属 Feather 图标集，spec 中“对应 Feather 图标”的约束不变；芯片也是常见的 AI 图示。Feather 没有 sparkles 图标。

**备选：** `react-icons/lu` 的 `LuSparkles`。否决：会混用图标集，并需要放宽 spec。

### D4：展示名 `AI Tools`

**选择：** `CATEGORY_LABELS.ai = "AI Tools"`。由此得到文档标题 `AI Tools - winstall`、详情页链接文案 `Browse AI Tools apps`、面包屑名 `AI Tools`。

**理由：** 与 `Developer Tools` 对仗，比 `AI` 更适合做标题，覆盖面比 `AI Assistants` 更广（包括本地模型运行器、AI 编辑器）。

### Risks / Trade-offs

- **[Risk] 前端先于后端上线，AI 货架为空。** → 空分类展示空网格（既有规格），不报错。上线顺序按 Migration Plan 执行。
- **[Risk] 后端先移除 `runtimes` 数据，前端 Runtimes 货架为空。** → 同上，影响为空网格；尽快发前端即可。
- **[Risk] 后端存的分类值不是 `ai`（例如 `AI`、`artificial_intelligence`）。** → 在 `utils/fetchCategoryApps.js` 的 `CATEGORY_API_LABEL_BY_SLUG` 中加映射，公开 slug 仍为 `ai`。实现前先抽检 `GET /apps/categories/ai`。
- **[Trade-off] 多货架应用的面包屑从 `Developer Tools` 变为 `AI Tools`。** → 见 D1，接受。
- **[Trade-off] 首页五张卡片不再是 `all` 之后的前五个分类。** `ai` 插到第一位后，`utilities` 退到第 6 个标签。窄视口下从首页点 Utilities，目标标签可能落在收起行之外；按既有规格，分类页会保持展开，行为正确，只是不如原先整齐。接受。

### Migration Plan

1. 后端补齐 `ai` 分类数据（暂时保留 `runtimes` 数据）。
2. 抽检 `GET /apps/categories/ai` 返回非空，确认分类值为 `ai`。
3. 发布前端。
4. 后端移除 `runtimes` 分类数据。

回滚：恢复 `SHELF_SLUGS`、`CATEGORY_LABELS`、`CATEGORY_ICONS` 三处改动并重新发布。若后端已移除 `runtimes` 数据，回滚后 Runtimes 货架为空网格。

## 列表卡片广告（extend-banner-ads-to-list-and-detail，2026-12-31）

以下内容来自变更 `2026-12-31-extend-banner-ads-to-list-and-detail`。与上文冲突时以本节为准，完整设计见 `openspec/specs/list-detail-ads/design.md`。

- 分类页与 `/apps` 的广告格改为 `SiteAdSlot`（`AD_SLOTS.appsList`，卡片尺寸），`useSiteAd("appsList")` 在页面顶层调用，切换分类不重新请求、不重复推曝光。
- 确定广告前先显示同高占位；广告列表为空时才不留格子。
