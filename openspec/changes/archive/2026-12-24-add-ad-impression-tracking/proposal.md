## Why

广告现在只上报点击 `ws_ad_click`，没有曝光数据，所以算不出点击率。首页的两组 A/B（`sba_home_ab_1`、`sba_home_ab_2`）只能比点击数，也无法确认两组实际展示量是否接近。

## What Changes

- 新增 GTM 事件 `ws_ad_impression`：首页广告确定并渲染出来就推送一条（加载即曝光），不检查是否在视口内、页面是否在前台。
- 只覆盖首页广告（`home-carousel`）。货架广告（`apps-list`、`app-detail`、`pack-list`）本次不采集曝光，以后需要时再单独加。
- 字段与 `ws_ad_click` 相同：`ad_id`、`ad_placement`、`ad_product`，外加所有事件都有的 `event` 和 `page_path`。
- 每次挂载首页广告位最多推送一次；离开首页再回来算一次新的展示。
- 与其它事件一样，只在用户已同意分析时推送，事后同意不补推。
- `ws_ad_click` 的行为、字段都不变。
- 不包含：给事件加实验名、选择来源（接口或兜底）等字段，这些不在本次范围内。

## Capabilities

### New Capabilities

（无）

### Modified Capabilities

- `gtm-event-tracking`：「未取得分析同意时不推送」的事件清单加入 `ws_ad_impression`；新增「首页广告曝光推送 ws_ad_impression」需求。

## Impact

- 代码：`utils/gtm.js` 新增事件名和 `trackAdImpression`；新增接入用的 hook（`hooks/useAdImpression.js`）；`components/homeCarousel.js` 接入（`components/DonateCard.js` 不变）；新增 Node 测试。
- GTM 容器：需要在 GTM 里为 `ws_ad_impression` 配置触发器和 GA4 事件标签，否则事件只进 `dataLayer`、不进 GA4。这一步不在仓库内，需要有容器权限的人操作。
- 数据量：大约每次首页浏览多一条事件，GA4 的事件量会有所上升。
- 隐私：不新增任何用户标识，字段与点击事件相同。
