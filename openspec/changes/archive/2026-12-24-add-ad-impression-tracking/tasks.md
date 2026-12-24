## 1. 推送函数

- [x] 1.1 在 `utils/gtm.js` 的 `GTM_EVENT` 中新增 `adImpression: "ws_ad_impression"`，新增 `trackAdImpression({ adId, adPlacement, adProduct })`：只放行 `home-carousel`，经 `pushGtmEvent` 推送 `ad_id`、`ad_placement`、`ad_product`
- [x] 1.2 新建 `test/gtmAdImpression.test.js`：已同意时推送字段正确；未同意、撤回同意、`adId` 为空、广告位不是 `home-carousel`（含三个货架位置）时不推送；缺 `adProduct` 时用 `adId`；推送前清空上一条事件的专有字段

## 2. 接入首页广告

- [x] 2.1 新建 `hooks/useAdImpression.js`：`enabled` 为真且有 `adId` 时在 effect 中调用一次 `trackAdImpression`，用 ref 记住已上报的 `adId`，避免重渲染或严格模式下重复推送
- [x] 2.2 `components/homeCarousel.js`：调用 `useAdImpression`，`enabled` 为 `status === "resolved" && ad`，广告位为 `home-carousel`；占位阶段不推
- [x] 2.3 `components/DonateCard.js` 不接入（货架广告本次不采集曝光），保持原样
- [x] 2.4 删除不再需要的可见性计时逻辑 `utils/adImpression.js` 及其测试（曾按"一半可见、连续 1 秒"实现，后按用户要求改为加载即曝光）

## 3. 验证

- [x] 3.1 运行 `npm test`，全部通过
- [x] 3.2 在浏览器中模拟已同意分析：首页广告渲染后立即出现一条 `ws_ad_impression`，字段正确；占位阶段没有；滚动不重复；离开首页再回来多一条；未同意时不推
- [x] 3.3 确认点击首页广告仍只推一条 `ws_ad_click`，且与曝光的 `ad_id`、`ad_placement` 一致；货架广告不推曝光

## 4. 上线

- [ ] 4.1 在 GTM 容器中新增 `ws_ad_impression` 的触发器和 GA4 事件标签（参数 `ad_id`、`ad_placement`、`ad_product`、`page_path`）并发布，需要有容器权限的人操作
- [ ] 4.2 上线后在 GA4 DebugView 中确认 `ws_ad_impression` 到达，参数完整

> 2026-12-24 按用户要求归档：4.1、4.2 需要有 GTM 容器和 GA4 权限的人在仓库外完成，归档时仍未勾选。
