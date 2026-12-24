## 1. 素材与数据

- [x] 1.1 从 `.demo/winstall-banner-remote-access.html` 和 `.demo/winstall-banner-anydesk.html`（D 方案）中解码配图 SVG，存为 `public/assets/ads/home/remoteAccessSetup.svg`、`anydeskAltAnim.svg`、`anydeskAltStatic.svg`。文件名不得包含 “banner”；把 eyebrow 小图标一并导出，或改用现有的 Splashtop 图标
- [x] 1.2 记录每张 SVG 的体积（目标单张不超过 60KB）：remoteAccessSetup 15.8KB、anydeskAltAnim 16.6KB、anydeskAltStatic 7.2KB、splashtopMark 1.3KB，均达标，不再用 SVGO 压缩；动画能否在 `<img>` 中播放在 5.3 中验证
- [x] 1.3 新建 `data/homeBannerAds.json`，按 design 第 1 条的字段写入 `sba-remote-access`、`sra_dm_dev_b1` 和 `sba_anydesk_alt` 三条广告。`utmCampaign`、`utmContent` 先用 design Open Questions 中写明的占位值

## 2. 选择逻辑

- [x] 2.1 新建 `utils/homeBannerAd.js`，实现 `selectHomeBannerAd(list, adIds)`：取第一个命中的 id，跳过未知 id；`adIds` 不是数组或命中不到时返回 `list[0]`；`list` 为空时返回 `null`
- [x] 2.2 在 `utils/homeBannerAd.js` 实现 `buildHomeBannerHref(ad)`：设置 `utm_source=winstall.app`、`utm_medium=referral`，以及该条的 `utmCampaign`、`utmContent`
- [x] 2.3 新建 `test/homeBannerAd.test.js`，覆盖以下情况：命中多个取第一个、跳过未知 id、空数组、`adIds` 非数组、全部未知、空列表、UTM 参数正确且不含 “banner”、`data/homeBannerAds.json` 至少 1 条且 id 互不相同
- [x] 2.4 新建 `hooks/useHomeBannerAd.js`：用 `fetchWinstallAPI("/ads?placement=home")` 和 1500ms 定时器竞速；状态分 `pending` / `resolved` 两种，进入 `resolved` 后不再变化；组件卸载后不再更新状态

## 3. 展示

- [x] 3.1 改写 `components/homeCarousel.js` 为单条广告：删除 `activeIndex`、自动播放、翻页按钮和 `IconTooltip`；`pending` 时渲染带 `aria-hidden` 的同高占位；列表为空时不渲染
- [x] 3.2 按 spec 顺序渲染 eyebrow、标题、副标题、CTA、商标声明，没有的项不渲染；配图用 `<picture>` 在“减少动画”时切换到 `imageStatic`；CTA 保留 `rel="sponsored noopener"`、`target="_blank"` 和 `trackAdClick`（`ad_placement` 仍为 `home-carousel`）
- [x] 3.3 按 design 第 4、6 条改写 `styles/homeCarousel.module.scss`：桌面三个断点下 banner 高度固定，900px 以下改为单列，占位与 banner 同高；删除 `adDecor`、`controls`、`ctrl`、`status`、`track` 等不再使用的样式

- [x] 3.4 让整个 banner 可点击：在 `styles/homeCarousel.module.scss` 中让 CTA 的 `::after` 铺满 banner，悬停 banner 时 CTA 呈现悬停样式；验证点击标题、配图和空白处都落在 CTA 链接上，且 Tab 只经过一个链接

## 4. 清理旧逻辑

- [x] 4.1 从 `utils/pickAd.js` 删除 `pickHomeBannerAds`、`selectDistinctProductAds`、`BANNER_SESSION_KEY`、`BANNER_AD_COUNT` 及只被它们使用的辅助函数；保留 `pickAd`、`getEnabledAds`、`buildAdHref`
- [x] 4.2 删除 `hooks/useHomeBannerAds.js`，并删除 `test/pickAd.test.js` 中与 banner 抽签相关的用例
- [x] 4.3 grep 确认 `image`、`banner-bg` 字段以及 `public/assets/ads/banner_bg_*.svg`、`ad_*.png` 没有其它引用后，从 `data/ads.json` 中删除这两个字段，并删除这些文件

## 5. 验证

- [x] 5.1 运行 `npm test`，全部通过
- [x] 5.2 在浏览器中打开首页，验证以下情况：
  - 本地无国家（返回 `[]`）时先显示占位，再显示列表第 1 条；
  - 拦截 `/ads` 并返回 `["sra_dm_dev_b1"]` 时显示 B1；
  - 让 `/ads` 延迟 3 秒返回时，1.5 秒后显示第 1 条，之后不再切换；
  - 让 `/ads` 返回 500 时，其它板块正常显示
- [x] 5.3 在宽度 1440、1300、1100、375px 下截图对照 demo，确认宽屏下占位替换前后 Top Categories 的位置不变，并检查开启“减少动画”时显示的是静态配图（宽屏不位移、动画能在 `<img>` 中播放，均已实测；浏览器工具无法模拟“减少动画”，只确认了 `<source media="(prefers-reduced-motion: reduce)">` 指向静态图，实机开启后请再看一眼）
- [ ] 5.4 和后端核对 `winstall-api` 中 `config/ads.json` 计划使用的 id 与 `data/homeBannerAds.json` 一致（`sba_anydesk_alt` 已对齐；`sba-remote-access`、`sra_dm_dev_b1` 后端尚未配置）

## 6. 暂缓事项（上线前必须确认，详见 design.md Open Questions）

- [ ] 6.1 和市场确认每条广告最终的 `utmCampaign` / `utmContent`、`utmCampaign` 中残留的 `SRA`、三条 id 的写法是否统一，然后更新 `data/homeBannerAds.json`
- [ ] 6.2 确定深色模式下 banner 的配色，以及是否给 `ws_ad_click` 增加 `country` 或曝光事件；如果需要，另开变更处理
