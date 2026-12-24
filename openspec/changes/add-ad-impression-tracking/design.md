## Context

- 埋点集中在 `utils/gtm.js`：事件名、字段、枚举都在注册表里定义（`GTM_EVENT`、`GTM_FIELD`、`GTM_VALUE`），推送统一走 `pushGtmEvent`，它先检查 Osano 的分析同意，再清空上一条事件的字段后推送（见 `openspec/specs/gtm-event-tracking/design.md` 第 1、6 条）。
- 广告点击已有 `trackAdClick`，广告位枚举 `GTM_VALUE.adPlacement` 已包含 `home-carousel`、`apps-list`、`app-detail`、`pack-list`。
- 首页广告由 `components/homeCarousel.js` 渲染：先显示占位，接口返回或超时后才确定广告，确定后不再切换。
- 货架广告由 `components/DonateCard.js` 渲染。本次按用户要求不采集货架广告的曝光，`DonateCard` 不改。

## Goals / Non-Goals

**Goals:**

- 首页广告每次加载记一次曝光，用"`ws_ad_click` 数 / `ws_ad_impression` 数"得到每条广告的点击率，并比较 A/B 两组。
- 实现尽量简单，不新增状态、不触发重渲染。

**Non-Goals:**

- 不做可见曝光（视口内、停留时长、前台）判断。
- 不给事件加实验名、选择来源（接口或兜底）、点击位置等新字段。
- 不改 `ws_ad_click`。
- 不采集货架广告（`apps-list`、`app-detail`、`pack-list`）的曝光。
- 不在仓库里配置 GTM 容器；只列为上线任务。

## Decisions

### 1. 加载即曝光

- 用户明确要求：广告确定并渲染出来就算一次曝光，即投放次数（served impression）。
- 曾经实现过"至少一半在视口内、连续 1 秒、页面在前台"的可见曝光，后按用户要求改掉。对首页广告来说两种口径差别很小：广告在首屏最上方，绝大多数访问都会看到；差别主要在"后台标签页打开、从未切回"的访问，这类访问现在也会计入。
- A/B 两组用同一口径，组间比较不受影响；只是点击率的绝对值会比可见口径略低。

### 2. 推送函数 `trackAdImpression`

- 在 `utils/gtm.js` 新增 `GTM_EVENT.adImpression = "ws_ad_impression"` 和 `trackAdImpression({ adId, adPlacement, adProduct })`，字段与 `trackAdClick` 一致；`adId` 为空，或广告位不是 `home-carousel` 时不推；没有 `adProduct` 时用 `adId`。只放行 `home-carousel`，是为了让代码和规范一致，避免以后有人误接货架广告。
- 同意检查、字段清空、`page_path` 都复用 `pushGtmEvent`，所以「未取得分析同意时不推送」「每条推送只携带该事件的字段」自动满足。加载时未同意就不推，之后同意也不补推。

### 3. hook `useAdImpression`

- `hooks/useAdImpression.js` 接收 `{ adId, adPlacement, adProduct, enabled }`，在 `enabled` 为真且有 `adId` 时，于 effect 中调用一次 `trackAdImpression`。
- 用一个 ref 记住已上报的 `adId`：同一挂载内重渲染不会重复推；开发环境下 React 严格模式重复执行 effect 时也只推一次。离开首页再进入会重新挂载，算新的一次。
- 首页在 `homeCarousel.js` 中调用，`enabled` 为 `status === "resolved" && ad`：占位阶段不推，广告列表为空时组件不渲染广告也不推。接口返回的广告和兜底广告都会走到 `resolved`，所以都会计入。
- 替代方案：在 `useHomeBannerAd` 里选定广告时直接推。那样曝光和渲染解耦（例如组件提前卸载也会推），且 hook 职责变杂，否决。

## Risks / Trade-offs

- [后台标签页、未滚到也算曝光] → 这是"加载即曝光"的定义，报表里应注明口径是投放次数，不是可见曝光。
- [事件量上升] → 每次首页浏览最多一条，量级接近首页浏览数，GA4 可以承受。
- [货架广告仍算不出点击率] → 这是本次有意的取舍；需要时在 `DonateCard` 里调用同一个 hook，并放开 `trackAdImpression` 的广告位限制。
- [GTM 容器没配置] → 事件只进 `dataLayer`，GA4 收不到。tasks 中单独列出，并在验收时用 GA4 DebugView 确认。

## Migration Plan

1. 前端随本变更上线。
2. 有 GTM 权限的人新增 `ws_ad_impression` 的触发器和 GA4 事件标签（参数 `ad_id`、`ad_placement`、`ad_product`、`page_path`），发布容器。
3. 在 GA4 DebugView 中确认事件到达，然后按 `ad_id` 计算"`ws_ad_click` 数 / `ws_ad_impression` 数"。
4. 回滚：回退本变更即可；GTM 中多出的触发器没有事件可触发，不影响其它数据。

## Open Questions

无。
