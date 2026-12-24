## Why

运营和开发想检查某条广告的实际效果时，只能清浏览器存储反复刷新碰运气；首页 banner 还受地区和 A/B 分组限制，本地很难看到其它地区或另一组的广告。需要一个直接指定广告的预览入口。

## What Changes

- 新增查询参数 `?ad=<id>`：页面上的广告位如果在自己的广告列表里找到这个 id，就直接展示这一条。
- 首页 banner：命中 banner 广告列表中任一版式可识别的广告即展示，不受地区和实验限制；不请求 `GET /ads`，不读写 A/B 分组记录，不显示占位等待。
- 货架等小广告位：命中 `data/ads.json` 中的广告即展示，已停用（`enabled: false`）的广告也可以预览；不读写会话内的抽取结果。
- 预览展示不推送 `ws_ad_impression`，点击预览广告不推送 `ws_ad_click`，避免污染统计；出站链接与 UTM 与正常展示一致。
- id 不存在、为空，或版式不被识别时，忽略该参数，按原有逻辑选择广告。
- 不包含：新增页面、受保护的预览开关或任何鉴权；所有广告本就是公开内容。

## Capabilities

### New Capabilities

- `ad-preview`：通过 `?ad=<id>` 预览指定广告。

### Modified Capabilities

（无。`home-geo-banner` 与 `gtm-event-tracking` 的现有要求在无 `?ad=` 或 id 无效时保持不变；预览的例外由 `ad-preview` 规定。）

## Impact

- 代码：新增 `utils/adPreview.js`；`utils/homeBannerAd.js` 新增 `findHomeBannerPreviewAd`；`utils/pickAd.js` 新增 `findPreviewAd`；`hooks/useHomeBannerAd.js`、`hooks/useRandomAd.js` 读取预览参数；`components/homeCarousel.js`、`components/DonateCard.js` 在预览时跳过上报；新增 `test/adPreview.test.js`。
- SEO：带 `?ad=` 的首页 canonical 仍指向不带参数的地址，不产生新的索引页。
- 公开 URL：只新增查询参数，`public-urls` 约束的路径不变。
