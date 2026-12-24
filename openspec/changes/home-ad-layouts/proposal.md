## Why

首页广告位已经按 `GET /ads?placement=home` 返回的 id 展示单条广告，但所有广告共用一种左文右图的浅色版式，视觉上像一张内容卡片，不够抓眼球。市场这次要新增 3 条广告，各自用不同的版式：广告 1、2 在后端的默认地区做 A/B 测试；广告 3 投给后端的 groupA 地区，和同一地区现有的 `sba_anydesk_alt` 做 A/B 测试（文案相同，只比版式）。后端只返回 id，所以"用哪种版式"和"A/B 怎么分组"都要由前端决定。

## What Changes

- 首页广告列表 `data/homeBannerAds.json` 的每条广告新增 `layout` 字段，前端按它选择版式组件。现有广告使用 `classic` 版式，展示效果不变；已没有地区投放的 `sra_dm_dev_b1` 和原兜底广告 `sba-remote-access` 删除，列表只留 4 条。
- 兜底改为：列表第 1 条属于实验时，接口失败的访客也在该实验内分组，而不是固定看到第 1 条。
- 新增 3 种版式，设计稿见 `.demo/sra-hero-concepts.html`：
  - `hereThere`（方案 E）：夜昼斜切分屏，"You're in Tokyo. Your PC's in Austin. Close enough."
  - `fpsHud`（方案 C）：帧数计数器和 4K / 60fps / 4:4:4 参数，"Remote that doesn't feel remote."
  - `billCut`（方案 G）：剪刀把账单剪掉一半并盖章，文案沿用 `sba_anydesk_alt`。
- 新增 3 条广告：广告 1 用 `hereThere`，广告 2 用 `fpsHud`，二者同属实验 `sba_home_ab_1`；广告 3 用 `billCut`，与现有的 `sba_anydesk_alt`（`classic`）同属实验 `sba_home_ab_2`。
- 新增 `experiment` 字段。接口返回的多个 id 属于同一实验时，前端不再固定取第一个，而是随机把访客分到其中一组，并在浏览器里记住，之后这个访客一直看到同一组。
- **BREAKING**：调整 `home-geo-banner` 中"MUST NOT 沿用之前保存的选择结果"的规定：每次进入首页仍然重新请求接口，但同一实验内的分组结果会保留下来。
- 所有版式左上角都显示"Splashtop 图标 + From Splashtop"角标，取代原先设计稿里的 "Sponsored" 文字；`classic` 用适配浅色背景的配色，原有的 eyebrow（标题上方的 "From Splashtop" 小字）删除，由角标取代。
- 新版式带 CSS 动画；系统开启"减少动画"时不播放动画，直接显示最终画面。
- 不做深色模式：新旧版式在深色主题下都使用各自的浅色或深色固定配色。

## Capabilities

### New Capabilities

（无）

### Modified Capabilities

- `home-geo-banner`：广告列表新增 `layout`、`experiment` 字段；选择规则加入 A/B 实验分组和分组保留；展示要求从单一版式改为按版式渲染，并新增 3 种版式与角标、动画要求。
- `home-trending`：「首页顶部展示单条地区广告」中"命中多个 id 时只展示第一个"的场景改为以 `home-geo-banner` 的选择规则为准（同一实验内按分组展示）。

## Impact

- 前置条件：`home-geo-banner` 目前只存在于已合并、未归档的 `geo-home-banner-ads` 变更里。本变更修改它的需求，实现前要先归档 `geo-home-banner-ads`（见 tasks 第 1 节）。
- 代码：`components/homeCarousel.js` 改为外壳加版式分发；新增 `components/homeAds/` 下的各版式组件和 `styles/homeAds/` 下的样式；`utils/homeBannerAd.js` 增加实验分组的纯函数；`hooks/useHomeBannerAd.js` 读写分组记录；`data/homeBannerAds.json` 增加 3 条广告和新字段、删除 `sra_dm_dev_b1`，插画里的固定文字放在 `components/homeAds/creativeContent.js`；`test/homeBannerAd.test.js` 补测试。
- 浏览器存储：新增一个 `localStorage` 键，只保存"实验名 → 分到的广告 id"，不含任何个人信息。
- 后端：`winstall-api` 的 `config/ads.json` 要在 `default` 分组返回广告 1、2 的 id，在 `groupA` 分组返回 `sba_anydesk_alt` 和广告 3 的 id。前端不需要改接口。
- 埋点：`ws_ad_click` 不变，`ad_id` 就能区分 A/B 两组。本变更不新增曝光事件，所以 A/B 只能比较两组的点击数和 Splashtop 侧的试用数（见 design.md Open Questions）。
- UTM：沿用每条广告写完整串的做法，`utmCampaign` 按知识库规则 `YYMMDD_WW_WW_EN_Winstall_{Product}_{Angle}` 写死，`utmContent` 为 `home-1` 到 `home-4`。
