## MODIFIED Requirements

### Requirement: 未取得分析同意时不推送

站点 MUST 只在用户已经同意分析时，向 `dataLayer` 推送本规格中的事件。同意尚未选择、分析被拒绝，或同意之后又被撤回，都视为未同意。未同意时，站点 MUST NOT 推送 `ws_page_loaded`、`ws_search`、`ws_app_install`、`ws_pack_install`、`ws_share`、`ws_ad_click`、`ws_ad_impression`、`ws_like` 或 `ws_installer_build`。用户事后同意时，站点 MUST NOT 补推同意之前已经发生的动作。推送失败或 `dataLayer` 不可用时，对应动作 MUST 照常完成。

#### Scenario: 未同意时复制命令不推送

- **WHEN** 用户尚未同意分析，并在软件详情成功复制安装命令
- **THEN** 命令仍复制成功，且 `dataLayer` 不出现 `ws_app_install`

#### Scenario: 撤回同意后不再推送

- **WHEN** 用户曾同意分析，随后撤回，再成功复制一个公开 Pack 的链接
- **THEN** `dataLayer` 不出现 `ws_share`

#### Scenario: 未同意时点赞不推送

- **WHEN** 用户尚未同意分析，并成功点赞一个软件
- **THEN** 点赞仍然成功，且 `dataLayer` 不出现 `ws_like`

#### Scenario: 未同意时下载安装包不推送

- **WHEN** 用户尚未同意分析，并在软件详情下载安装包
- **THEN** 安装包仍照常下载，且 `dataLayer` 不出现 `ws_installer_build`

#### Scenario: 未同意时看到广告不推送曝光

- **WHEN** 用户尚未同意分析，首页广告加载完成并显示
- **THEN** 广告照常显示，且 `dataLayer` 不出现 `ws_ad_impression`

## ADDED Requirements

### Requirement: 首页广告曝光推送 ws_ad_impression

已同意的用户进入首页、首页广告位确定了要展示的广告并渲染出来时，站点 MUST 推送一条 `ws_ad_impression`。只要广告被加载渲染就算一次曝光，不要求广告出现在视口内，也不要求页面处于前台或停留一定时长。

- 记录 MUST 带 `ad_id`（该广告的标识）、`ad_placement`（固定为 `home-carousel`）和 `ad_product`（该广告的产品标识；没有产品标识时使用 `ad_id`），字段取值规则与 `ws_ad_click` 相同。
- 接口返回的广告和兜底展示的广告都算曝光。
- 每次挂载首页广告位 MUST 最多推送一次：广告渲染后，滚动、重渲染都 MUST NOT 再推。离开首页后再进入，算一次新的曝光。
- 首页广告在占位阶段（尚未确定展示哪条广告）MUST NOT 推送；广告列表为空、广告位不渲染时 MUST NOT 推送。
- 货架广告（`apps-list`、`app-detail`、`pack-list`）MUST NOT 推送 `ws_ad_impression`。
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
- **THEN** `dataLayer` 中共出现两条 `ws_ad_impression`

#### Scenario: 曝光后点击各推各的

- **WHEN** 已同意的用户在首页点击广告
- **THEN** `dataLayer` 中先有一条加载时推送的 `ws_ad_impression`，点击时再出现一条 `ws_ad_click`，二者的 `ad_id` 相同，`ad_placement` 都是 `home-carousel`

#### Scenario: 货架广告不推曝光

- **WHEN** 已同意的用户在 Apps 列表看到货架广告
- **THEN** `dataLayer` 不出现 `ws_ad_impression`
