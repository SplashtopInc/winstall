# home-geo-banner Specification

## Purpose
首页顶部按访客所在地区只展示一条广告。展示哪一条，由 `winstall-api` 的 `GET /ads` 返回的广告 id 决定，广告的文案、配图和链接由前端的 banner 专用广告列表提供。接口拿不到结果时，固定展示列表第 1 条。
## Requirements
### Requirement: 首页 banner 使用独立的广告列表

首页 banner MUST 只从 banner 专用广告列表中取广告。该列表 MUST 与货架、App 详情、Pack 列表使用的广告列表相互独立：修改其中一个 MUST NOT 影响另一个的展示。列表 MUST 至少有 1 条广告，列表中各条的 `id` MUST 互不相同。列表顺序有意义：第 1 条是兜底广告。每条广告 MUST 提供 `id`、`product`、标题、副标题、CTA 文案、目标链接、配图（可以是动画 SVG 或静态图）、底色起止色；MAY 提供 eyebrow 文案及其小图标、“减少动画”时使用的静态配图和商标声明。

#### Scenario: 修改货架广告不影响 banner

- **WHEN** 运营停用或删除了货架广告列表中的某条广告
- **THEN** 首页 banner 的候选广告和兜底广告保持不变

#### Scenario: 列表第 1 条即兜底广告

- **WHEN** banner 广告列表依次为 `sba-remote-access`、`sra_dm_dev_b1`
- **THEN** 兜底广告为 `sba-remote-access`

### Requirement: 按接口返回的 id 选择广告

首页在浏览器中加载后 MUST 请求 `GET /ads?placement=home`，且每次进入首页都 MUST 重新请求，MUST NOT 沿用之前页面或会话保存的选择结果。系统 MUST 按响应中 `adIds` 的顺序，选第一个在 banner 广告列表中存在的 id，并展示该条广告。`adIds` 中本地列表没有的 id MUST 被跳过，且不导致报错。

#### Scenario: 命中多个 id 时取第一个

- **WHEN** 接口返回 `{"adIds": ["sra_dm_dev_b1", "sba-remote-access"], "placement": "home"}`，且两条都在本地列表中
- **THEN** banner 展示 `sra_dm_dev_b1`

#### Scenario: 跳过本地没有的 id

- **WHEN** 接口返回 `adIds` 为 `["unknown_ad", "sra_dm_dev_b1"]`，且 `unknown_ad` 不在本地列表中
- **THEN** banner 展示 `sra_dm_dev_b1`

### Requirement: 接口无可用结果时展示列表第 1 条

出现下列任一情况时，banner MUST 展示 banner 广告列表的第 1 条：

- 接口返回的 `adIds` 为空数组；
- 请求失败、返回非 2xx 状态，或响应不是包含 `adIds` 数组的 JSON；
- 请求超过设定的超时时长仍未返回；
- 未配置 API 地址，因而没有发出请求；
- `adIds` 中的 id 都不在本地列表中。

兜底时 MUST NOT 再按产品随机抽取广告，也 MUST NOT 让首页其它区块报错或变空。

#### Scenario: 未配置地区返回空清单

- **WHEN** 访客所在国家未被后端任何分组覆盖、后端也没有配置 `default` 分组，接口返回 `{"adIds": [], "placement": "home"}`
- **THEN** banner 展示列表第 1 条

#### Scenario: 接口超时

- **WHEN** `GET /ads` 在超时时长内没有返回
- **THEN** banner 展示列表第 1 条；之后接口即使返回结果，banner 也 MUST NOT 换成其它广告

#### Scenario: 接口出错不影响首页其它区块

- **WHEN** `GET /ads` 返回 HTTP 500
- **THEN** banner 展示列表第 1 条，Top Categories、Trending Apps、Featured Packs 照常渲染

### Requirement: 等待接口结果时显示占位

在确定要展示哪条广告之前，banner 区域 MUST 显示占位，且占位高度 MUST 与 banner 在同一视口宽度下的高度一致，使 banner 出现时下方内容不发生位移。确定之前 MUST NOT 展示任何广告。广告一旦展示，在本次页面访问中 MUST NOT 换成另一条。读屏软件 MUST NOT 把占位当作广告内容读出。

#### Scenario: 先显示占位再显示命中广告

- **WHEN** 访客打开首页，`GET /ads` 在 800ms 后返回 `adIds` 为 `["sra_dm_dev_b1"]`
- **THEN** 前 800ms 内 banner 区域只有占位，随后直接显示 `sra_dm_dev_b1`，期间不出现列表第 1 条

#### Scenario: banner 出现时下方内容不位移

- **WHEN** 访客在宽度 1440px 的视口中打开首页，占位被广告替换
- **THEN** Top Categories 板块的纵向位置在替换前后不变

### Requirement: banner 展示单条广告的内容与布局

banner MUST 一次只展示 1 条广告，MUST NOT 提供上一张、下一张、页码或自动轮播。banner 背景 MUST 为从该条起始色到结束色的渐变，MUST NOT 再显示额外的背景装饰图。文字区 MUST 从上到下依次展示：eyebrow（若有）、标题、副标题、CTA 按钮、商标声明（若有）。没有 eyebrow 或商标声明的广告，MUST NOT 为它们留出空白。视口宽度大于 900px 时，文字区 MUST 在左、配图在右，二者垂直居中；视口宽度不大于 900px 时，配图 MUST 在文字区上方并水平居中。配图 MUST 作为装饰图片，对读屏软件隐藏。

系统开启“减少动画”偏好时，若该条广告提供了静态配图，MUST 展示静态配图而不是动画配图；没有提供静态配图时 MUST 展示动画配图。

#### Scenario: 带 eyebrow 的广告

- **WHEN** 展示的广告 eyebrow 为 “From Splashtop”，且没有商标声明
- **THEN** 标题上方显示 “From Splashtop”，CTA 下方不出现商标声明，也不留空白

#### Scenario: 带商标声明的广告

- **WHEN** 展示的广告商标声明为 “AnyDesk is a trademark of its respective owner.”
- **THEN** 该文字显示在 CTA 按钮下方

#### Scenario: 减少动画时显示静态配图

- **WHEN** 访客的系统开启了“减少动画”，展示的广告同时提供了动画配图和静态配图
- **THEN** banner 只显示静态配图

#### Scenario: 窄屏配图在上

- **WHEN** 访客在宽度 375px 的视口中查看 banner
- **THEN** 配图位于文字区上方，标题、副标题和 CTA 依次排在配图下方

### Requirement: banner 的出站链接与点击上报

整个 banner MUST 可点击：在 banner 任意位置（包括文字、配图、CTA 和空白处）点击，效果 MUST 与点击 CTA 相同。鼠标悬停在 banner 任意位置时，指针 MUST 显示为可点击，且 CTA MUST 呈现悬停样式。banner 内 MUST 只有一个链接，即 CTA，读屏软件和键盘 Tab 只会遇到这一个链接。

CTA MUST 在新标签页打开该条广告的目标链接，链接 MUST 带 `rel="sponsored noopener"`。链接 MUST 带 `utm_source=winstall.app`、`utm_medium=referral`，以及该条广告各自的 `utm_campaign` 与 `utm_content`。已同意的用户点击 banner 时，站点 MUST 推送且只推送一条 `ws_ad_click`，其中 `ad_placement` 为 `home-carousel`，`ad_id` 为该条广告的 `id`，`ad_product` 为该条广告的 `product`。仅展示广告 MUST NOT 推送 `ws_ad_click`。

#### Scenario: 点击 banner CTA

- **WHEN** 已同意的用户点击 `sba-remote-access` 的 CTA
- **THEN** 新标签页打开带 `utm_source=winstall.app` 与 `utm_medium=referral` 的目标链接，`dataLayer` 出现一条 `ws_ad_click`，`ad_placement` 为 `home-carousel`，`ad_id` 为 `sba-remote-access`

#### Scenario: 点击 banner 的标题或配图

- **WHEN** 已同意的用户点击 `sba-remote-access` 的标题或配图
- **THEN** 新标签页打开与 CTA 相同的目标链接，`dataLayer` 出现且只出现一条 `ws_ad_click`，`ad_id` 为 `sba-remote-access`

#### Scenario: 键盘只经过一个链接

- **WHEN** 键盘用户用 Tab 键经过 banner
- **THEN** 焦点只在 CTA 上停留一次

#### Scenario: 只看不点不上报

- **WHEN** 已同意的用户看到 banner 但没有点击
- **THEN** `dataLayer` 不出现 `ws_ad_click`

