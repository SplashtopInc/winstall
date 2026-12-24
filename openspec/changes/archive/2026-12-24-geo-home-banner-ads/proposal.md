## Why

首页轮播现在由前端从 `data/ads.json` 按产品随机抽 2 条。不同地区的访客看到的都是同一批广告，市场无法按地区投放。`winstall-api` 已经上线公开接口 `GET /ads?placement=home`，按访客 IP 的国家返回广告 id 清单。前端需要改为按这份清单显示广告，并换成市场确认的新版单条大 banner 样式（参考 `.demo/winstall-banner-anydesk.html`、`.demo/winstall-banner-remote-access.html`）。

## What Changes

- 新增首页 banner 专用广告列表，和货架广告列表 `data/ads.json` 分开。列表的第 1 条兜底广告。
- 首页挂载后请求 `GET /ads?placement=home`。按接口返回顺序，显示第一个在本地 banner 列表中存在的 id。
- 接口返回空清单、请求失败、超时，或者返回的 id 都不在本地列表里时，显示本地列表的第 1 条。
- 拿到接口结果（或判定为兜底）之前，banner 区域显示固定高度的骨架屏，不显示任何广告，避免先显示一条再换成另一条。
- **BREAKING**：首页不再按产品随机抽 2 条轮播。删除轮播的上一张、下一张、自动播放，`home-a` / `home-b` 后缀，`banner-bg` 背景装饰，以及会话键 `winstall_home_banner_ad_ids`。首页同一时间只显示 1 条广告。
- banner 换成新版布局：左边是文字（可选的 eyebrow、标题、副标题、CTA、可选的商标声明），右边是动画 SVG 配图。系统开启“减少动画”时改显示静态配图。
- 货架、App 详情、Pack 列表上的广告（`DonateCard`、`pickAd`、`data/ads.json`）保持不变。

## Capabilities

### New Capabilities

- `home-geo-banner`：首页按地区展示单条广告。内容包括 banner 广告列表的结构、向 `GET /ads` 请求与选择规则、兜底规则、加载占位，以及新版 banner 的展示要求。

### Modified Capabilities

- `home-trending`：删除「首页轮播组合第 1 名与广告」（按产品随机抽 2 条），新增「首页顶部展示单条地区广告」，规则以 `home-geo-banner` 为准。
- `icon-button-tooltips`：首页不再有轮播翻页按钮。OpenSpec 不支持在 MODIFIED 中删除场景，所以把「图标按钮在悬停或键盘聚焦时显示提示」和「提示完整显示在视口内」改为 REMOVED 加 ADDED（新名称、规则不变，只去掉轮播的行和场景）；「触屏点按与鼠标点击不留下提示」的示例改为点赞按钮。

## Impact

- 代码：`components/homeCarousel.js`、`styles/homeCarousel.module.scss`、`hooks/useHomeBannerAds.js`、`utils/pickAd.js`（删除 banner 专用抽签函数，货架用的 `pickAd`、`buildAdHref` 保留）、`test/pickAd.test.js`，以及新增的 banner 广告列表、选择逻辑和测试。
- 素材：在 `public/assets/ads/` 下新增动画 SVG 和静态 SVG 配图。
- 接口：前端开始在浏览器里直接请求 `winstall-api` 的 `GET /ads`。该接口不需要鉴权，响应头是 `Cache-Control: private, no-store`。地区和 id 的映射由 `winstall-api` 的 `config/ads.json` 维护，目前是空的，所以上线后所有访客都先看到兜底广告，直到后端配好映射。
- 埋点：`ws_ad_click` 的 `ad_placement` 继续用 `home-carousel`，字段不变。
- 暂不处理（见 design.md「Open Questions」）：UTM 格式和素材命名、深色模式配色、埋点要不要加国家或曝光事件。
