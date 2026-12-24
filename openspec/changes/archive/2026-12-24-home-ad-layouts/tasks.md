## 1. 前置

- [x] 1.1 归档 `geo-home-banner-ads`，确认 `openspec/specs/home-geo-banner/spec.md` 已生成，且本变更 MODIFIED 的三条需求标题与其完全一致；归档前按记忆提醒用户该变更未勾的 5.4、6.1
- [x] 1.2 归档后运行 `openspec validate home-ad-layouts --strict`，通过

## 2. 数据与选择逻辑

- [x] 2.1 在 `utils/homeBannerAd.js` 新增 `HOME_AD_LAYOUTS`（`classic`、`hereThere`、`fpsHud`、`billCut`），把 `selectHomeBannerAd` 改为 `selectHomeBannerAd(list, adIds, { storedArms, random })`，返回 `{ ad, arm }`：跳过本地不存在或版式不认识的 id；第一个命中项不属于实验时直接返回；属于实验时在同一实验的命中项中按已存分组或等概率随机选择；没有命中时返回列表第 1 条且 `arm` 为 `null`
- [x] 2.2 在 `data/homeBannerAds.json` 追加 `sba_here_there`（`hereThere`）、`sba_fps_hud`（`fpsHud`）、`sba_bill_cut`（`billCut`）三条，前两条 `experiment` 为 `sba_home_ab_1`；文案取自 `.demo/sra-hero-concepts.html` 的 E、C、G，`sba_bill_cut` 的标题、副标题、CTA、商标声明照抄 `sba_anydesk_alt`；`product` 为 `SBA`，`utmCampaign` 暂等于 id，`utmContent` 为 `home-e`、`home-c`、`home-g`；现有三条不改，列表第 1 条仍是 `sba-remote-access`
- [x] 2.3 更新 `test/homeBannerAd.test.js`：保留原有用例并改为新签名；新增用例覆盖版式不认识的 id 被跳过、非实验广告取第一个、同一实验按已存分组选择、已存分组不在候选中时重新随机、`random` 为 0 和 0.99 时分别选到两端、兜底返回 `arm: null`、列表第 1 条没有 `experiment`、每条广告的 `layout` 都在 `HOME_AD_LAYOUTS` 中且带齐该版式要求的字段
- [x] 2.4 改 `hooks/useHomeBannerAd.js`：接口返回后读取 `localStorage` 的 `winstall_home_ad_arms`（解析失败视为 `{}`），调用新的 `selectHomeBannerAd`，`arm` 不为空时只写回该实验的那一项；读写都用 `try/catch` 包住；超时和兜底路径不改写分组记录

## 3. 外壳与公共部件

- [x] 3.1 把现有展示从 `components/homeCarousel.js` 抽到 `components/homeAds/classicAd.js`（样式移到 `styles/homeAds/classicAd.module.scss`），确认 `classic` 广告在各断点下的展示与改动前一致
- [x] 3.2 改 `components/homeCarousel.js` 为外壳：保留 `aria-label="Sponsored"` 的 section、占位和 `--slot-min-h` 断点；按 `layout` 选择版式组件；生成接好 `href`、`rel="sponsored noopener"`、`target="_blank"`、`trackAdClick` 的 CTA 传给版式组件，并保留 CTA `::after` 铺满 banner 的写法
- [x] 3.3 新建 `components/homeAds/fromSplashtopTag.js` 和对应样式：左上角白底图标 `assets/ads/home/splashtopMark.svg` 加文字 "From Splashtop"，图标 `alt=""`

## 4. 新版式

- [x] 4.1 新建 `components/homeAds/hereThereAd.js` 与 `styles/homeAds/hereThereAd.module.scss`：夜昼斜切背景、标题加强调句、CTA；配图区为笔记本、显示器、两地城市与时间标签、带光点的虚线弧；配图区按 design 第 5 条用容器单位随配图框缩放；≤900px 配图框移到文字上方
- [x] 4.2 新建 `components/homeAds/fpsHudAd.js` 与 `styles/homeAds/fpsHudAd.module.scss`：深色背景、标题、副标题、CTA；配图区为远程桌面画面、"FPS 60" 标签、参数列表、背景描边 "60"、移动的鼠标指针
- [x] 4.3 新建 `components/homeAds/billCutAd.js` 与 `styles/homeAds/billCutAd.module.scss`：品牌蓝背景、标题（"guaranteed." 高亮）、副标题、CTA、左下角商标声明；配图区为 "$$$$" 账单、剪刀、掉落的右半张和印章，动画只播一次且不超过 3 秒；账单上不出现金额，不出现竞品 Logo
- [x] 4.4 三个新版式都加上 `@media (prefers-reduced-motion: reduce)`：关闭动画并直接设为最终状态（`billCut` 隐藏右半张、显示印章；`fpsHud` 固定 60；`hereThere` 光点停在终点）
- [x] 4.5 三个新版式的配图区设为 `aria-hidden="true"`，标题、副标题、CTA 为真实文字；确认 banner 内 Tab 只经过 CTA 一个链接

## 5. 验证

- [x] 5.1 运行 `npm test`，全部通过
- [x] 5.2 在浏览器中拦截 `/ads`，分别返回 `["sba_here_there", "sba_fps_hud"]`、`["sba_bill_cut"]`、`[]`，确认：实验返回时展示其中一条并写入 `winstall_home_ad_arms`，刷新后保持同一条；清空存储后可能分到另一条；`sba_bill_cut` 以 `billCut` 版式展示；空数组时展示 `sba-remote-access` 且分组记录不变
- [x] 5.3 在宽度 1440、1300、1150、1000、375px 下截图三个新版式和 `classic`，对照 `.demo/sra-hero-concepts.html`；确认宽屏下每个版式的 banner 高度不超过 `--slot-min-h`，占位替换前后 Top Categories 的位置不变
- [x] 5.4 点击三个新版式的标题、配图和空白处，确认都打开同一个带正确 UTM 的链接，`dataLayer` 只出现一条 `ws_ad_click`，`ad_id` 为该条广告的 id
- [x] 5.5 确认禁用 `localStorage` 时 banner 正常展示、控制台没有未捕获的错误；确认深色主题下新版式配色与浅色主题一致
- [x] 5.6 检查开启"减少动画"时三个新版式显示最终画面（浏览器工具无法模拟"减少动画"，已确认三个版式的 media 规则都已生效加载，请用户实机开启后再看一眼）

## 6. 上线前确认

- [x] 6.1 和后端核对 `config/ads.json`：`default` 分组为 `["sba_here_there", "sba_fps_hud"]`，`groupA` 分组为 `["sba_anydesk_alt", "sba_bill_cut"]`（建议写在 `placements.home` 下），id 与 `data/homeBannerAds.json` 完全一致；如后端改了 id，同步修改数据和测试
- [x] 6.3 给 `sba_anydesk_alt` 和 `sba_bill_cut` 加上 `experiment: "sba_home_ab_2"`，使 groupA 的两条广告做 A/B；`npm test` 通过
- [x] 6.4 精简 `data/homeBannerAds.json`：去掉 `titleAccent`、`here`、`there`、`stats`、`stamp`，插画固定文字移到 `components/homeAds/creativeContent.js`，标题用 `\n` 分行并由 `components/homeAds/accentTitle.js` 高亮最后一行；删除 `sra_dm_dev_b1`；测试补上 `sba_home_ab_2` 两组文案一致、插画文字与文案一致两项
- [x] 6.5 删除兜底广告 `sba-remote-access`，列表只留 4 条（`sba_here_there`、`sba_fps_hud`、`sba_anydesk_alt`、`sba_bill_cut`）；兜底改为在列表第 1 条所属的实验内按分组选择，hook 每次都读取分组记录；补上兜底分组的单元测试
- [x] 6.6 删除已无广告引用的配图 `public/assets/ads/home/remoteAccessSetup.svg`（原 `sba-remote-access` 使用）
- [x] 6.7 修复悬停问题：去掉 CTA 悬停位移（会让铺满 banner 的点击层缩回按钮大小，造成闪烁）；广告外层从 `<article>` 改为 `<div>`，避开全站 `article a` 的紫色下边框和悬停半透明；按钮悬停样式只在鼠标位于按钮本身时出现（外壳用 `data-pointer-on-cta` 标记），整块仍可点击
- [x] 6.8 `classic` 版式也显示 From Splashtop 角标（`fromSplashtopTag` 新增 `tone="light"`），窄屏顶部内边距加到 44px 避免压住配图
- [x] 6.9 去掉 From Splashtop 角标的 `backdrop-filter`（模糊会把圆角外的深色页面背景拉进广告，在角标左上角形成阴影），并给角标加与广告位一致的 22px 左上圆角
- [x] 6.10 `utmCampaign` 按规则写死为 `261224_WW_WW_EN_Winstall_SBA_{HereThere|FpsHud|AnyDeskAlt|BillCut}`，`utmContent` 为 `home-1` 到 `home-4`；测试检查格式、产品码和唯一性
- [x] 6.11 删除 `classic` 的 eyebrow（组件、样式、规范与场景），测试拒绝数据里出现 `eyebrow` / `eyebrowIcon`
- [x] 6.2 确认实际上线日期（与 `utmCampaign` 的 `261224` 不同时改日期段），以及 "50% cheaper than AnyDesk, guaranteed" 的法务意见

> 6.1、6.2 已于 2026-12-24 由用户确认：后端按约定配置了四个 id（本地 `winstall-api` 的 `config/ads.json` 为 `default` → `sba_here_there`、`sba_fps_hud`，`groupA` → `sba_anydesk_alt`、`sba_bill_cut`，写在分组的 `default` 下）；上线日期与 `utmCampaign` 的 `261224` 一致，法务意见已确认。
