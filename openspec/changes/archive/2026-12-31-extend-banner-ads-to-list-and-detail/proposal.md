## Why

首页 banner 已经按地区和 A/B 分组展示四条 Splashtop 广告，但 Apps 列表页和 App 详情页还在用另一套随机抽取的旧广告（`DonateCard` + `data/ads.json`）。两套广告的文案、样式和统计口径都不一样，A/B 实验也只覆盖首页。现在把同一条广告按三种尺寸放进首页、列表页和详情页，访客在各页看到的是同一条广告，实验数据也能覆盖全部广告位。设计稿见 `.demo/ads-redesign/v5-placements.html`，已确认采用。

## What Changes

- Apps 列表页（`/apps`、`/category`、`/category/<slug>`）和 App 详情页（`/apps/:id`）改用首页 banner 的广告列表。每个页面在浏览器中各自请求 `GET /ads?placement=<广告位>`，`apps-list` 用于列表页，`app-detail` 用于详情页。选广告、兜底和超时规则与首页相同。
- 接口无可用结果时，三个广告位（含首页）都固定展示广告列表第 1 条，不再在第 1 条所属的 A/B 实验内按分组选择。
- A/B 分组记录由三个广告位共用：访客在首页分到哪一组，在列表页和详情页看到的也是这一组。
- `GET /ads` 的成功结果在浏览器本地缓存 5 分钟，三个广告位共用这一份缓存：缓存有效时任何页面都不调用接口，缺缓存的页面带上自己的 `placement` 请求，结果供三个广告位共用。首页从"每次进入都请求"改为同样遵循这条规则。共用缓存的前提是后端对三个广告位返回相同结果；目前后端只配置了 `default`，满足这一前提。
- 同一条广告有三种尺寸：
  - 首页 banner：现状不变。
  - 列表卡片：占网格一格，与 App 卡片同高；显示标题、CTA、商标声明和精简插画，不显示副标题。
  - 详情横条：占满内容宽度、高 184px；插画沿用首页那套并等比缩小，窄屏时插画在文字上方。
- 列表页和详情页在确定广告之前显示占位：列表页占一个与 App 卡片同高的骨架格，详情页占与横条同高的区域。
- 出站链接的 `utm_content` 改为按广告位生成（`home-N`、`apps-list-N`、`app-detail-N`），首页的值保持不变。
- 统计货架广告曝光：列表页和详情页的广告渲染后推送 `ws_ad_impression`，`ad_placement` 分别为 `apps-list`、`app-detail`；使用缓存、没有调用接口时同样推送。点击时照旧推送 `ws_ad_click`。
- `?ad=<id>` 预览覆盖这三个广告位。
- **BREAKING**（代码清理）：删除旧的随机广告：`DonateCard`、`useRandomAd`、`pickAd`、`data/ads.json` 及其测试和样式。Pack 详情页早已不渲染 `PackAppsList`（`pack-list` 广告位实际不存在），一并去掉其中的广告和 `pack-list` 这个 `ad_placement` 取值。旧广告的 `?ad=` 预览（可预览已停用广告）随之取消。
- 对运营配置的约束：三个广告位共用缓存，所以 `winstall-api` 的 `config/ads.json` 对 `home`、`apps-list`、`app-detail` 必须返回相同的广告 id。目前各分组只有 `default` 清单，已满足，本次不需要改后端。以后如果要按广告位配置不同的广告，需要先改前端缓存规则。

## Capabilities

### New Capabilities

- `list-detail-ads`：Apps 列表页和 App 详情页的广告位，包括接口请求与选择规则、占位、两种尺寸各自展示的内容、出站链接、点击上报和动画。

### Modified Capabilities

- `home-geo-banner`：banner 广告列表成为站内唯一的广告列表，由首页、列表页、详情页三个广告位共用；A/B 分组记录跨广告位共用；`utm_content` 改为按广告位加编号生成；新增接口结果在本地缓存 5 分钟（三个广告位共用一份），首页不再每次进入都请求。
- `category-browse`：分类货架的广告改用新的广告来源，在接口返回前先占一格，`utm_content` 改为 `apps-list-N`。
- `gtm-event-tracking`：`ws_ad_click` 的 `ad_placement` 取值去掉 `pack-list`；`ws_ad_impression` 不再只限首页，列表页和详情页也推送。
- `ad-preview`：`?ad=` 在三个广告位都从 banner 广告列表查找，不再有 `data/ads.json` 的预览。

## Impact

- 代码：
  - 选广告：`hooks/useHomeBannerAd.js`、`utils/homeBannerAd.js`。按广告位参数化，并抽出通用的广告位外壳。
  - 版式：`components/homeCarousel.js`、`components/homeAds/*`、`styles/homeAds/*`、`styles/homeCarousel.module.scss`。每个版式新增卡片和横条两种尺寸。
  - 页面：`pages/apps.js`、`pages/category/[[...slug]].js`、`components/AppDetailView.js`。改用新的广告位组件。
  - 埋点：`utils/gtm.js`。曝光允许的广告位；删除 `pack-list`。
  - 删除：`components/DonateCard.js`、`styles/donateCard.module.scss`、`hooks/useRandomAd.js`、`utils/pickAd.js`、`test/pickAd.test.js`、`data/ads.json`；去掉 `components/PackAppsList.js` 中的广告。
- 数据：`data/homeBannerAds.json` 的 `utmContent` 改为编号字段。
- 后端：不需要改动。上线前核对三个 placement 的返回值相同。
- 统计：GTM 中 `ws_ad_impression` 的触发器要确认没有限定 `ad_placement` 为 `home-carousel`。
- 运营：后端改了分组配置后，已访问过的访客最多要 5 分钟才会拿到新结果。
- 测试：`test/homeBannerAd.test.js`、`test/adPreview.test.js`、`test/gtmAdImpression.test.js`，以及新增的广告位选择和 UTM 测试。
