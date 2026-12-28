## Why

应用详情页 `/apps/:id` 不区分“应用不存在”和“接口故障”。winstall-api 超时或返回 5xx 时，页面取不到数据，就把 “App not found” 当成正常结果缓存，覆盖原本可用的页面，最长 1 小时。对用户来说，一次短暂的接口故障会变成“这个应用没了”；对搜索引擎来说，已收录页面的内容会突然消失。

同时，真正不存在的应用返回 HTTP 200。线上实测 `https://winstall.app/apps/Nope.DoesNotExist12345` 为 200、标题 `App not found | winstall`，属于 Soft 404。`noindex-apps-query-pages` 已把“不存在的 `/apps/:id` 返回真 404”列为未处理项。

## What Changes

- winstall-api 对该应用返回 404 时，`/apps/:id` 返回 HTTP 404，仍显示现有的 `App not found` 内容与相似应用推荐。
- winstall-api 超时、网络失败、返回其他错误状态，或返回内容不是应用时，视为故障：
  - 已有可用页面的，继续显示上一次成功生成的页面，接口恢复后自动更新。
  - 从未成功生成过的，返回 HTTP 500 和可重试的错误页，不缓存为“不存在”。
- 不带点号的 id（如 `/apps/trending`、`/apps/suggest`）不可能是 winget 包 id，直接返回 404，不请求接口。
- 新增全站 500 页，样式与现有错误页一致。
- 首次访问尚未生成的应用页时，不再先显示骨架屏，改为等服务端生成后直接返回完整页面。这是返回正确状态码和正确错误页的前提，理由见 `design.md`。
- 不改变任何公开 URL，不加重定向。已下架应用的墓碑页不变。

不在本次范围：首页与 `/apps` 列表在接口故障时的表现、`/packs/:id` 与 `/category/*` 的 Soft 404、错误监控。

## Capabilities

### New Capabilities

- `app-detail-availability`: 应用详情页在应用存在、不存在与接口故障三种情况下的 HTTP 状态、页面内容与恢复行为。

### Modified Capabilities

（无。`soft-deleted-apps` 与 `app-detail-title` 中关于 `App not found` 页及其标题的要求继续成立。）

## Impact

- 代码：`pages/apps/[id].js`、`pages/404.js`、新增 `pages/500.js`、新增 `utils/appDetailResult.js`。
- 测试：新增 `test/appDetailResult.test.js`。
- SEO：不存在的 `/apps/:id` 会在 Search Console 中从 Soft 404 逐步转为“未找到 (404)”，属预期变化。
- 监控：接口故障期间，未生成过的应用页会返回 500，此前是 200。
- 无接口、依赖或数据变更。
