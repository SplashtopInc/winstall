## Context

- 首页 banner 由 `hooks/useHomeBannerAd.js` 决定展示哪条：先请求 `GET /ads?placement=home`，按返回的 id 和 A/B 分组（localStorage `winstall_home_ad_arms`）选择，超时或出错时兜底。展示哪一组实验取决于后端按地区返回的 id，本地无法切到其它地区的实验。
- 货架等小广告位由 `hooks/useRandomAd.js` 调用 `utils/pickAd.js` 的 `pickAd`，从 `data/ads.json` 的启用广告中随机抽 1 条，结果存进 sessionStorage `winstall_ad_id`。
- `components/homeCarousel.js` 在广告确定后推送 `ws_ad_impression`，两个广告位点击时推送 `ws_ad_click`。
- banner 广告 id 使用下划线（如 `sba_bill_cut`），货架广告 id 使用连字符（如 `aem-fleet-deploy`），两个列表没有重复 id。

## Goals / Non-Goals

**Goals:**

- 用一个查询参数 `?ad=<id>` 直接看到任意一条广告，包括其它地区、另一个 A/B 组和已停用的货架广告。
- 预览不改变访客原有的 A/B 分组和会话抽取结果，也不进入统计。
- 判断逻辑写成不依赖 `window` 的纯函数，用 Node 原生测试覆盖。

**Non-Goals:**

- 不做鉴权或环境限制：广告都是公开内容，线上也可以预览。
- 不新增预览页面，不在页面上加"预览中"标识。
- 不改 `winstall-api`。

## Decisions

- **一个参数同时服务两类广告位**：各广告位只在自己的列表里查找该 id，找不到就忽略参数。两个列表的 id 不重叠，所以一个 `?ad=` 只会影响一个广告位，不需要区分参数名。测试中断言两份列表 id 不重叠，防止以后冲突。
- **读取位置**：在 effect 中读 `window.location.search`（`utils/adPreview.js` 的 `currentAdPreviewId`），而不是 `router.query`。首页是静态生成页，`router.query` 在首次渲染时可能还没就绪；两个 hook 本来就在 effect 中选广告，直接读地址最简单，也不会造成服务端与客户端渲染不一致。
- **首页预览跳过接口**：命中预览时直接给出结果，不请求 `GET /ads`，也不出现占位等待。预览的目的就是绕过地区与分组，请求接口没有意义。
- **用 `preview: true` 标记广告对象**：hook 给预览广告加上这个字段，`homeCarousel` 据此关闭曝光上报并在点击时跳过 `ws_ad_click`，`DonateCard` 在点击时跳过上报。出站链接和 UTM 保持不变，便于核对真实链接。
- **货架预览包含停用广告**：`findPreviewAd` 不过滤 `enabled`，方便上线前检查；首页 banner 预览仍要求版式可识别，否则没有可渲染的组件。

## Risks / Trade-offs

- 任何人都能用 `?ad=` 看到指定广告，包括已停用的货架广告。这些广告本就是公开内容，风险可以接受。
- 预览时点击出站链接仍会带 UTM 到达目标站，目标站的统计会多一次来自 winstall 的访问。量很小，不做处理。
- 带 `?ad=` 的页面 canonical 仍指向不带参数的地址，不会产生新的索引页。

## 三个广告位共用一份列表（extend-banner-ads-to-list-and-detail，2026-12-31）

以下内容来自变更 `2026-12-31-extend-banner-ads-to-list-and-detail`。与上文冲突时以本节为准，完整设计见 `openspec/specs/list-detail-ads/design.md`。

- `?ad=` 在首页、Apps 列表页、App 详情页都从 `data/homeBannerAds.json` 查找；旧货架列表和"预览已停用广告"一并去掉，旧 id 会被忽略。
- 预览由 `hooks/useSiteAd.js` 处理：不请求接口，不读写 `winstall_ad_ids` 缓存与 `winstall_home_ad_arms` 分组，不推曝光和点击。
