## Context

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

## Goals / Non-Goals

**Goals:**

- 只改词表与图标两处数据，所有消费方自动跟随，不在消费方写 `ai` 或 `runtimes` 特例。
- `runtimes` 退役完全走既有保底路径，不新增重定向规则。

**Non-Goals:**

- Express 页的静态分类数据。
- 为 `runtimes` 做别名或专门验证。

## Decisions

### D1：`ai` 放在 `SHELF_SLUGS` 第一位

**选择：** `SHELF_SLUGS` 改为 `ai`、`browser`、`development`、…、`screenshots`，共 14 项。`CATEGORY_SLUGS` 随之为 `all`、`ai`、…。

**理由：** AI 是新的重点分类，放在第一位可以保证它在收起状态的标签行里可见。以后首页加 AI 入口时，也符合“首页卡片取 `all` 之后前 N 个分类”的既有约定。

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

### D5：首页 AI 卡片放第一张，替换 Utilities

**选择：** `TOP_CATEGORY_SLUGS` 改为 `ai`、`browser`、`development`、`documents`、`communication`。`components/topCategories.js` 新增 `toneAi`，删掉不再使用的 `toneUtilities`。AI 卡片用洋红色调，排在 Browsers 的紫色之前，延续五张卡片从洋红到青蓝的色相渐变；明暗两套色值与其它卡片保持同样的亮度层级。

**理由：** 首页五张卡片仍然正好是 `all` 之后的前五个标签，延续既有约定，从首页点进去后对应标签在收起行可见。保持五张卡片，网格列数不用改。

**备选：** 做成第六张卡片。否决：网格是五列，需要改列数，并且打破“首页卡片等于前五个标签”的约定。

## Risks / Trade-offs

- **[Risk] 前端先于后端上线，AI 货架为空。** → 空分类展示空网格（既有规格），不报错。上线顺序按 Migration Plan 执行。
- **[Risk] 后端先移除 `runtimes` 数据，前端 Runtimes 货架为空。** → 同上，影响为空网格；尽快发前端即可。
- **[Risk] 后端存的分类值不是 `ai`（例如 `AI`、`artificial_intelligence`）。** → 在 `utils/fetchCategoryApps.js` 的 `CATEGORY_API_LABEL_BY_SLUG` 中加映射，公开 slug 仍为 `ai`。实现前先抽检 `GET /apps/categories/ai`。
- **[Trade-off] 多货架应用的面包屑从 `Developer Tools` 变为 `AI Tools`。** → 见 D1，接受。

## Migration Plan

1. 后端补齐 `ai` 分类数据（暂时保留 `runtimes` 数据）。
2. 抽检 `GET /apps/categories/ai` 返回非空，确认分类值为 `ai`。
3. 发布前端。
4. 后端移除 `runtimes` 分类数据。

回滚：恢复 `SHELF_SLUGS`、`CATEGORY_LABELS`、`CATEGORY_ICONS` 三处改动并重新发布。若后端已移除 `runtimes` 数据，回滚后 Runtimes 货架为空网格。
