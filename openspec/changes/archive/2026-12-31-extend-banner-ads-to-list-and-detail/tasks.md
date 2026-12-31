## 1. 上线前置（仓库外）

- [x] 1.1 用 `curl "<api>/ads?placement=home"`、`placement=apps-list`、`placement=app-detail` 核对三者返回的 `adIds` 相同（后端各分组只配置了 `default`，无需改配置）
- [x] 1.2 在 GTM 中确认 `ws_ad_impression` 的触发器和变量没有限定 `ad_placement = home-carousel`，必要时加上 `apps-list`、`app-detail`

## 2. 数据与纯函数

- [x] 2.1 在 `utils/homeBannerAd.js` 中新增 `AD_SLOTS`（`home`、`appsList`、`appDetail` 三项，含 `api`、`gtm`、`utm`、`size`），以及按广告位生成请求路径的函数
- [x] 2.2 `data/homeBannerAds.json`：把 `utmContent: "home-N"` 改为 `utmVariant: "N"`；`buildHomeBannerHref(ad, slot)` 生成 `<slot.utm>-<utmVariant>`
- [x] 2.3 在 `utils/homeBannerAd.js` 中新增缓存纯函数 `readCachedAdIds(raw, now)` 与 `serializeCachedAdIds(adIds, placement, now)`：三个广告位共用一份 `{ adIds, at, placement }`，5 分钟有效，读取时不比较 `placement`；解析失败或 `at` 晚于 `now` 视为无缓存
- [x] 2.4 为缓存纯函数补测试：4 分 59 秒内有效、5 分钟后失效、任一广告位写入的缓存对其它广告位同样有效、新写入覆盖旧缓存、非法内容与未来时间视为无缓存、空 `adIds` 也能缓存
- [x] 2.5 更新 `test/homeBannerAd.test.js`：必填字段改为 `utmVariant` 且各条编号互不相同；三个广告位生成的 `utm_content` 分别为 `home-N`、`apps-list-N`、`app-detail-N`；标题不超过 3 行、总长不超过 60 个字符
- [x] 2.6 兜底改为固定展示列表第 1 条：`selectHomeBannerAd` 在没有命中时直接返回第 1 条且不返回分组；测试覆盖空列表、`null`、未知 id，以及各种已保存分组和随机数下都得到第 1 条

## 3. 选广告 hook 与通用外壳

- [x] 3.1 新增 `hooks/useSiteAd.js`：由 `useHomeBannerAd` 泛化而来，参数为 `(slotKey, visitKey)`，先读 `localStorage` 的 `winstall_ad_ids`，共用缓存有效时直接用缓存的 `adIds` 选广告、不请求；否则请求 `/ads?placement=<api>`，成功结果（包括超时后才到达的）写入缓存，失败不写；超时、兜底、`?ad=` 预览（不读写缓存）与 `winstall_home_ad_arms` 读写不变；`visitKey` 变化时重新确定广告；存储不可用时照常请求；`useHomeBannerAd` 改为调用它，或直接删除并改调用方
- [x] 3.2 为 `useSiteAd` 补测试（可只测其中的纯函数部分）：三个广告位共用分组记录，任一广告位写入的分组在其它广告位生效；`?ad=` 时不请求、不读写分组
- [x] 3.3 从 `components/homeCarousel.js` 抽出 `components/siteAdSlot.js`：按 `size` 渲染占位，提供唯一的 `Cta`，上报 `trackAdClick`（`slot.gtm`）与 `useAdImpression`，用 `IntersectionObserver` 在首次进入视口时给根节点加 `data-inview`，并把 `size` 传给版式组件
- [x] 3.4 `HomeCarousel` 改用 `SiteAdSlot`，确认首页 banner 的 DOM、类名、占位高度和上报与改动前一致
- [x] 3.5 `utils/gtm.js`：`IMPRESSION_PLACEMENTS` 允许 `home-carousel`、`apps-list`、`app-detail`；从 `GTM_VALUE.adPlacement` 删除 `packList`；更新 `test/gtmAdImpression.test.js`（列表页与详情页会推曝光，`pack-list` 点击与曝光都不推）

## 4. 详情横条（size = strip）

- [x] 4.1 外壳为横条设置 `container-type: inline-size; container-name: adSlot` 与 `--slot-min-h: 184px`，各版式根节点加 `.strip` 修饰类，调整标题（26px，各行行内显示，保留强调色）、副标题、CTA（40px）、内边距和商标声明位置
- [x] 4.2 `.strip` 下放大插画内的小字（两地标签、帧数标签、参数说明、印章小字），保证不小于 8px
- [x] 4.3 `@container adSlot (max-width: 880px)` 时插画移到文字上方并居中，标题按换行分行；按 375px 宽下四条中最高的一条确定横条与占位的 `min-height`，并写注释说明重新测量的时机
- [x] 4.4 `classic` 横条：配图高度随横条，按需为 `.strip` 调整 `classicAd.module.scss`
- [x] 4.5 版式动画只在 `[data-inview]` 下播放；确认"减少动画"时直接显示最终画面

## 5. 列表卡片（size = card）

- [x] 5.1 四个版式组件新增 `size === "card"` 的精简 DOM，插画中的固定文字只从 `creativeContent.js` 取；按设计稿实现 `hereThere`、`fpsHud`（含参数行）、`billCut`（"$$" 半张账单加印章）、`classic` 四种卡片
- [x] 5.2 卡片样式：`height: 100%; min-height: 186px`，左上角标、文字区约占 58%、CTA 贴底、商标声明在左下角；`@container adSlot (min-width: 400px)` 时放大标题；补上卡片的"减少动画"规则
- [x] 5.3 在 1440（310px）、1024（约 452px）、375（335px）三种格子宽度下检查四条卡片，确认文字与插画互不遮挡、与同行 App 卡片同高

## 6. 接入页面

- [x] 6.1 `pages/apps.js`：在页面顶层调用 `useSiteAd("appsList")`；没有搜索词时，在下标 0 的应用之后渲染 `<li>` 包裹的 `SiteAdSlot`，`status === "empty"` 时不渲染这一格；去掉 `DonateCard`
- [x] 6.2 `pages/category/[[...slug]].js`：在页面顶层调用 `useSiteAd("appsList")`，去掉 `useRandomAd("apps-list")` 与 `shelfAd` 判断，在 `.adCell` 中渲染 `SiteAdSlot`；确认切换分类、Load more 都不会重新请求或重复推送曝光
- [x] 6.3 `components/AppDetailView.js`：在组件顶层调用 `useSiteAd("appDetail", app._id)`，在 `.donateWrap` 中渲染 `SiteAdSlot`，去掉 `DonateCard`；确认站内跳到另一个 App 时会重新确定广告，缓存有效时不请求
- [x] 6.4 `components/PackAppsList.js`：去掉 `DonateCard` 的引用和 `index === 3` 处的广告

## 7. 删除旧的随机广告

- [x] 7.1 删除 `components/DonateCard.js`、`styles/donateCard.module.scss`、`hooks/useRandomAd.js`、`utils/pickAd.js`、`test/pickAd.test.js`、`data/ads.json`
- [x] 7.2 全仓搜索 `DonateCard`、`useRandomAd`、`pickAd`、`ads.json`、`pack-list`，确认除 openspec 归档记录外没有残留引用

## 8. 预览与测试

- [x] 8.1 更新 `test/adPreview.test.js`：去掉对 `data/ads.json` 与 `findPreviewAd` 的测试；banner 广告列表的 id 在三个广告位都能预览
- [x] 8.2 运行 `npm test`，全部通过
- [x] 8.3 本地启动后，用 `?ad=<id>` 在 `/`、`/apps`、`/category/development` 和某个 App 详情页逐条检查四条广告；在 1440 下确认详情横条替换占位时 "More by" 不位移、列表页第 2 个应用卡片不位移
- [x] 8.4 在浏览器网络面板中确认：清空缓存后先进入任一页面只请求一次（带该页的 placement），5 分钟内再进入首页、`/apps`、详情页都不再请求；把 `winstall_ad_ids` 中的 `at` 改到 6 分钟前后会重新请求；接口返回 500 后下一次进入仍会请求
- [x] 8.5 在已同意分析的状态下检查 `dataLayer`：列表页与详情页各推一条 `ws_ad_impression`（`apps-list` / `app-detail`），点击各推一条 `ws_ad_click`；切换分类不重复推送；`?ad=` 预览不推送
- [x] 8.6 归档时手工更新 `openspec/specs/ad-preview/spec.md` 的 Purpose：去掉"货架等小广告位可预览已停用的广告"，改为三个广告位都从 banner 广告列表预览
