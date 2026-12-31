## MODIFIED Requirements

### Requirement: 点击广告推送 ws_ad_click

已同意的用户激活一条广告的出站链接时，站点 MUST 推送一条 `ws_ad_click`。`ad_id` MUST 为该广告的标识。`ad_placement` MUST 为 `home-carousel`、`apps-list` 或 `app-detail`。`ad_product` MUST 为该广告的产品标识；没有产品标识时使用 `ad_id`。每次激活只推一条。轮播的上一条或下一条、广告仅仅曝光，MUST NOT 推送。广告出站链接上已有的 `utm_source`、`utm_medium`、`utm_campaign`、`utm_content` MUST 保持不变。

#### Scenario: 点击首页轮播广告

- **WHEN** 已同意的用户激活首页轮播中一条广告的出站链接
- **THEN** `dataLayer` 出现一条 `ws_ad_click`，`ad_placement` 为 `home-carousel`，并带有该广告的 `ad_id` 和 `ad_product`

#### Scenario: 切换轮播

- **WHEN** 已同意的用户只按首页轮播的上一条或下一条
- **THEN** `dataLayer` 不出现 `ws_ad_click`

#### Scenario: 不再上报 pack-list

- **WHEN** 代码以 `ad_placement` 为 `pack-list` 调用广告点击上报
- **THEN** `dataLayer` 不出现 `ws_ad_click`

### Requirement: 首页广告曝光推送 ws_ad_impression

已同意的用户进入首页、首页广告位确定了要展示的广告并渲染出来时，站点 MUST 推送一条 `ws_ad_impression`。只要广告被加载渲染就算一次曝光，不要求广告出现在视口内，也不要求页面处于前台或停留一定时长。

- 记录 MUST 带 `ad_id`（该广告的标识）、`ad_placement`（固定为 `home-carousel`）和 `ad_product`（该广告的产品标识；没有产品标识时使用 `ad_id`），字段取值规则与 `ws_ad_click` 相同。
- 接口返回的广告、按本地缓存选出的广告和兜底展示的广告都算曝光。
- 每次挂载首页广告位 MUST 最多推送一次：广告渲染后，滚动、重渲染都 MUST NOT 再推。离开首页后再进入，算一次新的曝光。
- 首页广告在占位阶段（尚未确定展示哪条广告）MUST NOT 推送；广告列表为空、广告位不渲染时 MUST NOT 推送。
- Apps 列表页与 App 详情页的广告按「列表页与详情页广告曝光推送 ws_ad_impression」推送，本条只约束首页。
- 曝光 MUST NOT 推送 `ws_ad_click`；点击 MUST NOT 补推或重复推送 `ws_ad_impression`。

#### Scenario: 首页广告加载即曝光

- **WHEN** 已同意的用户打开首页，广告位确定展示 `sba_fps_hud` 并渲染出来
- **THEN** `dataLayer` 立即出现一条 `ws_ad_impression`，`ad_id` 为 `sba_fps_hud`，`ad_placement` 为 `home-carousel`，`ad_product` 为 `SBA`

#### Scenario: 占位阶段不推

- **WHEN** 已同意的用户打开首页，`GET /ads` 尚未返回，广告位只显示占位
- **THEN** `dataLayer` 不出现 `ws_ad_impression`；广告确定并渲染后才推送一条

#### Scenario: 不在视口或在后台也算曝光

- **WHEN** 已同意的用户在后台标签页打开首页，广告渲染完成后从未切回该标签页
- **THEN** `dataLayer` 仍出现一条 `ws_ad_impression`

#### Scenario: 同一次展示只推一次

- **WHEN** 已同意的用户在首页上下滚动多次，页面也发生了重渲染
- **THEN** `dataLayer` 中只出现一条 `ws_ad_impression`

#### Scenario: 再次进入首页算新的曝光

- **WHEN** 已同意的用户从首页进入 `/apps`，再回到首页
- **THEN** `dataLayer` 中共出现两条 `ad_placement` 为 `home-carousel` 的 `ws_ad_impression`

#### Scenario: 曝光后点击各推各的

- **WHEN** 已同意的用户在首页点击广告
- **THEN** `dataLayer` 中先有一条加载时推送的 `ws_ad_impression`，点击时再出现一条 `ws_ad_click`，二者的 `ad_id` 相同，`ad_placement` 都是 `home-carousel`

#### Scenario: 货架广告不推曝光

- **WHEN** 已同意的用户在 Apps 列表看到广告
- **THEN** 该广告推送的 `ws_ad_impression` 的 `ad_placement` 为 `apps-list`，`dataLayer` 中不会因此出现 `ad_placement` 为 `home-carousel` 的记录

## ADDED Requirements

### Requirement: 列表页与详情页广告曝光推送 ws_ad_impression

已同意的用户在 Apps 列表页（`/apps`、`/category`、`/category/<slug>`）或 App 详情页，广告位确定了要展示的广告并渲染出来时，站点 MUST 推送一条 `ws_ad_impression`。计算口径与首页相同：广告渲染即算曝光，不要求进入视口；接口返回的广告、按本地缓存选出的广告和兜底展示的广告都算。

- `ad_placement` MUST 在列表页为 `apps-list`，在详情页为 `app-detail`；`ad_id` 与 `ad_product` 的取值规则与 `ws_ad_click` 相同。
- 占位阶段、广告列表为空、广告位不渲染时 MUST NOT 推送。
- 每次页面访问 MUST 最多推送一次：在同一个列表页内切换分类、Load more、滚动或重渲染 MUST NOT 再推；进入另一个 App 的详情页算一次新的曝光。
- 预览（`?ad=`）展示的广告 MUST NOT 推送。

#### Scenario: 列表页广告曝光

- **WHEN** 已同意的用户打开 `/apps`，广告位确定展示 `sba_bill_cut` 并渲染出来
- **THEN** `dataLayer` 出现一条 `ws_ad_impression`，`ad_id` 为 `sba_bill_cut`，`ad_placement` 为 `apps-list`，`ad_product` 为 `SBA`

#### Scenario: 详情横条在首屏之外也算曝光

- **WHEN** 已同意的用户打开某个 App 详情页，没有滚动到底部的横条
- **THEN** 横条渲染后 `dataLayer` 出现一条 `ws_ad_impression`，`ad_placement` 为 `app-detail`

#### Scenario: 列表页占位阶段不推

- **WHEN** 已同意的用户打开 `/apps`，广告位还在占位阶段
- **THEN** `dataLayer` 不出现 `ad_placement` 为 `apps-list` 的 `ws_ad_impression`；广告渲染后才推送一条

#### Scenario: 切换分类不重复曝光

- **WHEN** 已同意的用户在 `/category/development` 看到广告后切换到 `/category/browsers`
- **THEN** `dataLayer` 中 `ad_placement` 为 `apps-list` 的 `ws_ad_impression` 仍只有一条
