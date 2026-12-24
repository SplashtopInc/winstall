## 1. 读取预览参数

- [x] 1.1 新建 `utils/adPreview.js`：`readAdPreviewId(search)` 读取并去空白 `ad` 参数，空值返回 null；`currentAdPreviewId()` 读取当前页面地址，服务端返回 null
- [x] 1.2 `utils/homeBannerAd.js` 新增 `findHomeBannerPreviewAd(list, id)`：返回列表中该 id 且版式可识别的广告，否则 null
- [x] 1.3 `utils/pickAd.js` 新增 `findPreviewAd(ads, id)`：返回列表中该 id 的广告（含停用的），否则 null

## 2. 接入广告位

- [x] 2.1 `hooks/useHomeBannerAd.js`：命中预览时直接给出带 `preview: true` 的广告，不请求接口、不读写分组
- [x] 2.2 `hooks/useRandomAd.js`：命中预览时优先展示，带 `preview: true`，不读写会话抽取结果
- [x] 2.3 `components/homeCarousel.js`：预览时不推 `ws_ad_impression`、点击不推 `ws_ad_click`
- [x] 2.4 `components/DonateCard.js`：预览时点击不推 `ws_ad_click`

## 3. 验证

- [x] 3.1 新建 `test/adPreview.test.js` 并运行 `npm test`，全部通过
- [x] 3.2 在浏览器中打开 `/?ad=sba_bill_cut`、`/?ad=no_such_ad`、`/apps?ad=aem-fleet-deploy`，确认展示结果、分组与会话记录不变、`dataLayer` 无广告事件
