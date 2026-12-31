## Context

动机见 `openspec/changes/archive/2026-12-31-extend-banner-ads-to-list-and-detail/proposal.md`，行为契约见同目录 `spec.md` 与 `specs/` 下各能力。以下现状描述的是该变更实施之前的情况：

- 首页：`components/homeCarousel.js` 是广告位外壳，负责占位、唯一的出站链接、点击与曝光上报。`hooks/useHomeBannerAd.js` 请求 `GET /ads?placement=home`，1500ms 超时，并读写 `localStorage` 的 `winstall_home_ad_arms`。`utils/homeBannerAd.js` 提供纯函数 `selectHomeBannerAd`、`buildHomeBannerHref` 等。四个版式组件在 `components/homeAds/`，样式在 `styles/homeAds/`；插画用 `art(px)`（插画框高度的 `cqh`，参考画布高 300px）绘制，`--slot-*` 尺寸由 `styles/homeCarousel.module.scss` 按视口断点给出。
- 列表页：`pages/apps.js` 与 `pages/category/[[...slug]].js` 在下标 0 的应用之后渲染 `<DonateCard placement="apps-list" />`；`/category` 外面还包了一层 `<li className={styles.adCell}>`，`/apps` 没有包。
- 详情页：`components/AppDetailView.js` 底部的 `.donateWrap` 里渲染 `<DonateCard placement="app-detail" />`；"More by" 与 Related apps 在 `pages/apps/[id].js` 中位于 `AppDetailView` 之后。
- Pack：`components/PackAppsList.js` 里有一个 `pack-list` 广告，但这个组件自 `c1bb8bd` 起已没有任何页面引用，Pack 详情页实际上没有广告。`DonateCard` 除这三处外没有其它使用者。
- 后端：`winstall-api` 的 `GET /ads` 先查访客所属分组的 `placements[placement]`，没有就用该分组的 `default` 清单；都没有时返回 `[]`。
- 设计稿：`.demo/ads-redesign/v5-placements.html`（列表卡片、详情横条两种尺寸，已确认采用）。

## Goals / Non-Goals

**Goals:**

- 三个广告位共用一套选广告逻辑和一个广告位外壳，只靠广告位参数区分请求、上报和 UTM。
- 首页 banner 的外观、尺寸和行为保持不变。
- 版式组件按尺寸渲染：详情横条复用首页插画的 DOM 和 `art()` 单位；列表卡片单独构图。

**Non-Goals:**

- 不删除 `components/PackAppsList.js` 本身（未使用组件的清理另做），只去掉其中的广告。
- 不把首页 banner 现有的视口断点改成容器查询。
- 不做服务端或 CDN 缓存，缓存只在访客浏览器中。
- 不改后端（代码与配置都不改：三个 placement 目前都落到各分组的 `default` 清单）。

## Decisions

### 1. 广告位描述集中在一张表里

在 `utils/homeBannerAd.js`（后续可改名为 `utils/siteAd.js`）中定义：

```js
export const AD_SLOTS = {
  home:      { api: "home",       gtm: "home-carousel", utm: "home",       size: "banner" },
  appsList:  { api: "apps-list",  gtm: "apps-list",     utm: "apps-list",  size: "card" },
  appDetail: { api: "app-detail", gtm: "app-detail",    utm: "app-detail", size: "strip" },
};
```

请求路径、GTM 的 `ad_placement`、`utm_content` 前缀和展示尺寸都从这张表取，避免三处各写一份字符串。`api` 与 `gtm` 的值沿用已有命名：`apps-list`、`app-detail` 本来就是 `GTM_VALUE.adPlacement` 的合法值，后端 placement 直接用同名，排查时更容易对上。

备选方案是把 placement 作为散落的参数传入，已否决：同一个广告位要在 hook、外壳、UTM、GTM 四处保持一致，散落的字符串容易漏改。

### 2. `useSiteAd(slotKey, visitKey)` 取代 `useHomeBannerAd`

把 `useHomeBannerAd` 的逻辑原样泛化：请求 `/ads?placement=${AD_SLOTS[slotKey].api}`，超时、`?ad=` 预览和分组读写都不变（兜底改为固定展示列表第 1 条，见决策 11），并在请求前先查本地缓存（见决策 10）；分组记录仍存在 `winstall_home_ad_arms`，键名不改，这样首页已有访客的分组可以直接带到其它广告位。`visitKey` 变化时重新确定广告（缓存有效时不请求），用于详情页在站内跳到另一个 App（传 app id）；列表页不传，整个页面挂载期间只确定一次。

`useHomeBannerAd` 保留为 `useSiteAd("home")` 的一行封装，也可以直接删掉并改调用方。

**hook 放在页面层，不放在格子里。** 列表页的广告格在 `apps.map` 里渲染，换分类后第 1 个应用的 key 会变，格子会被重新挂载。若 hook 在格子内，每次换分类都会重新请求、闪一次占位，曝光也会多推一条，违反规范。所以在 `pages/apps.js`、`pages/category/[[...slug]].js` 页面组件顶层调用 hook，把 `{ status, ad }` 作为 props 传给格子；这样请求也能和应用列表的请求并行发出。详情页在 `AppDetailView` 顶层调用，`visitKey` 为 `app._id`。

### 3. 通用外壳 `SiteAdSlot`

从 `homeCarousel.js` 抽出 `components/siteAdSlot.js`，props 为 `{ slot, state, className }`，负责：

- 占位：按 `size` 渲染不同高度的占位，并设 `aria-hidden`、`aria-busy`；
- 唯一的出站链接 `Cta`：沿用"指针在按钮上才显示悬停样式"的处理；
- 点击上报 `trackAdClick({ adPlacement: slot.gtm })` 与曝光 `useAdImpression`；
- 按版式选组件，并传入 `size`。

`HomeCarousel` 改为 `<SiteAdSlot slot={AD_SLOTS.home} state={useSiteAd("home")} />`，渲染出的 DOM 和类名保持不变。列表页外层仍包一个 `<li>`（`/apps` 也补上，与 `/category` 一致，保证 `ul > li` 结构正确）。

`utils/gtm.js` 中 `IMPRESSION_PLACEMENTS` 改为三个广告位全部允许；`GTM_VALUE.adPlacement` 删除 `packList`，点击和曝光都不再接受 `pack-list`。

### 4. 版式组件按 `size` 分支

每个版式组件接收 `size: "banner" | "strip" | "card"`：

- `banner`：现状，不改。
- `strip`：沿用 banner 的 DOM 和插画。外壳上设 `--slot-min-h: 184px`，插画框的高度随之变为 184px，`art()` 自动按比例缩小。根节点加 `.strip` 修饰类，覆盖标题字号（26px）、CTA 尺寸（40px）、内边距，并把标题各行改成行内显示。插画内的标签、参数小字在 `.strip` 下放大约 1.35 倍，保证不小于 8px（规范要求）。
- `card`：返回一套单独的精简 DOM（见设计稿），插画元素用固定 px 绘制，不依赖 `--slot-*`。

**窄屏切换用容器查询，只用于新尺寸。** 外壳设 `container-type: inline-size; container-name: adSlot`。`strip` 在 `@container adSlot (max-width: 880px)` 时插画移到上方（实现时由 640px 调整而来：640–880px 之间文字列只剩约 260–380px，fpsHud 标题和副标题会折成多行，横条高到 228–249px）；`card` 在 `@container adSlot (min-width: 400px)` 时放大标题。首页 banner 仍用现有的 `@media (max-width: 900px)`。

备选方案是把首页的媒体查询也统一改成容器查询，已否决：首页在 900px 附近的表现已经量过、写进了规范（占位高度与 banner 一致），改断点基准要重新测量，超出本次范围。代价是版式样式里会同时存在两种查询，靠 `.strip`、`.card` 修饰类隔开，互不影响。

**插画中的固定文字**仍只从 `components/homeAds/creativeContent.js` 取，卡片和横条也一样，现有"插画文字与标题一致"的测试同样覆盖这两种尺寸。

### 5. 尺寸与占位高度

- 横条：占位与广告共用一个按容器宽度分档的 `min-height`，每档取四条中最高的一条（实测，注释写明"新增版式或文案变长时重新测量"，与首页做法相同），保证占位与广告等高：
  - 大于 1040px：184px；
  - 881–1040px：198px（fpsHud 的副标题折成两行）；
  - 不大于 880px：插画在上，插画高度封顶（hereThere / fpsHud 150px、billCut 160px、classic 134px），按 375px 视口（容器 325px）下四条中最高的一条取 412px；更宽时文字折行更少，只会更矮，较矮的广告在占位高度内垂直居中。
- 卡片：格子随网格行拉伸，卡片 `height: 100%; min-height: 186px`；占位格与 App 卡片同样被行高撑开，所以不会位移。卡片内容必须能放进 186px，这一点用 1440 下 310px 宽的格子验证。

### 6. 动画只在进入视口后播放

外壳用一个 `IntersectionObserver`（阈值约 0.4），广告第一次进入视口时在根节点加 `data-inview`，之后断开观察；版式样式里的 `animation` 只在 `[data-inview]` 下生效。首页 banner 本来就在首屏，加载后立即进入视口，行为不变。曝光上报不依赖这个标记。不支持 `IntersectionObserver` 的环境直接加上标记。

`billCut` 横条沿用首页的剪账单动画（只播一次，约 2.65s）；卡片只有印章落下。"减少动画"沿用各版式现有的 `prefers-reduced-motion` 规则，并为 `.card` 补上对应规则。

### 7. UTM：数据里只存编号

`data/homeBannerAds.json` 中把 `utmContent: "home-1"` 改为 `utmVariant: "1"`，`buildHomeBannerHref(ad, slot)` 生成 `${slot.utm}-${ad.utmVariant}`。首页链接得到的仍是 `home-1` 到 `home-4`，现有报表不受影响。测试改为校验编号互不相同，以及三个广告位生成的值。

备选方案是在数据里为每个广告位各写一个 `utmContent`，已否决：每增加一个广告位，每条广告都要多写一个字段，而且容易写错。

### 8. 页面改动

- `pages/apps.js`：`!hasActiveQuery && index === SHELF_AD_INDEX` 时渲染 `<li><SiteAdSlot slot={AD_SLOTS.appsList} state={adState} /></li>`；`state.status === "empty"` 时不渲染这一格。
- `pages/category/[[...slug]].js`：去掉 `useRandomAd("apps-list")` 与 `shelfAd` 判断，改为同样的写法。
- `components/AppDetailView.js`：在组件顶层调用 `useSiteAd("appDetail", app._id)`，`.donateWrap` 中改为 `<SiteAdSlot slot={AD_SLOTS.appDetail} state={adState} />`，位置不变。
- `components/PackAppsList.js`：去掉 `DonateCard` 的引用和 `index === 3` 处的广告。

### 9. 删除旧的随机广告

列表页和详情页换掉之后，`DonateCard` 只剩未被使用的 `PackAppsList` 在引用，所以整套旧广告一并删除：`components/DonateCard.js`、`styles/donateCard.module.scss`、`hooks/useRandomAd.js`、`utils/pickAd.js`、`test/pickAd.test.js`、`data/ads.json`。`utils/adPreview.js` 保留（新 hook 仍用它读 `?ad=`）。`sessionStorage` 中的 `winstall_ad_id` 不再读写，旧值留在访客浏览器里无害，不做清理。

备选方案是保留旧代码以备回滚，已否决：回滚靠回退前端版本即可，留着无人使用的第二套广告只会让人误以为它还在生效。

### 10. 接口结果在 localStorage 缓存 5 分钟

缓存放在 `localStorage` 的一个键 `winstall_ad_ids` 中，值为 `{ "adIds": [...], "at": <毫秒时间戳>, "placement": "<发出请求的广告位>" }`，三个广告位共用这一份。`placement` 只用于排查问题，读取时不比较。读写都放在 `utils/homeBannerAd.js` 的纯函数里（`readCachedAdIds(raw, now)`、`serializeCachedAdIds(adIds, placement, now)`），hook 只负责调用 `window.localStorage`，这样有效期、解析失败、时间倒退等情况都能在 Node 测试里覆盖。

- 缓存的是 `adIds`，不是选中的广告：命中缓存后仍走 `selectHomeBannerAd` 和分组记录，结果与当时请求接口时一致；前端广告列表更新后，缓存中的 id 也会按新列表重新过滤。
- 只缓存成功结果（2xx 且 `adIds` 为数组，空数组也算）。失败不缓存，下一次进入页面时立即重试，避免一次故障让访客 5 分钟都只看到兜底广告。
- 超时后才到达的成功结果仍然写入缓存，但不改变本次已展示的广告；这样网络慢的访客下一页能直接用真实结果。实现上就是 `fetch` 的 `then` 里先写缓存，再检查 `settled`。
- 有效期从写入时算起，固定 5 分钟，命中时不续期。`at` 晚于当前时间（访客改了系统时钟）时视为无效。
- `?ad=` 预览直接返回，不读不写缓存。
- 缺缓存的页面仍带自己的 `placement` 请求（`home`、`apps-list`、`app-detail`），后端日志能看出请求来自哪个页面，以后要按广告位区分时也不用改请求。

**为什么三个广告位共用一份缓存。** 后端目前每个分组只配置了 `default` 清单，`placements` 查不到时都会退回到它，所以三个 placement 拿到的 `adIds` 完全相同。共用一份缓存后，访客 5 分钟内无论先进哪个页面，全站只调用一次接口；也不会出现首页和列表页因为各自缓存的时间不同、在后端改配置时短暂看到不同实验的情况。

备选方案：

- 按广告位分开缓存：在三个 placement 结果相同的现状下，只会让同一访客在 5 分钟内多发两次结果一样的请求，暂不采用。如果后端以后开始按 placement 配置不同的清单，需要改回分开缓存（规范要改，缓存值里已经记录了 `placement`，迁移时可以直接按它过滤）。

- `sessionStorage`：关掉标签页就失效，跨标签页也不共享，起不到"5 分钟内不调用"的效果，已否决。
- 内存缓存：整页刷新或从外部链接进入就失效，与"本地保留 5 分钟"的要求不符，已否决。
- 缓存选中的广告：会绕过分组记录和前端列表的更新，已否决。

### 11. 接口失败时固定展示列表第 1 条

接口无可用结果（失败、超时、空列表、id 都不在本地列表）时，三个广告位都固定展示 `data/homeBannerAds.json` 的第 1 条，不再在第 1 条所属实验内按分组选择，也不读写 `winstall_home_ad_arms`。这样兜底结果完全确定，运营只需调整列表顺序就能决定故障时展示什么。

代价：第 1 条现在是 `sba_here_there`，它属于实验 `sba_home_ab_1`。分到 `sba_fps_hud` 的访客遇到接口失败时会看到 `sba_here_there`，这次曝光计入 `sba_here_there`；分析实验时可以按需排除兜底期间的数据。分组记录不变，接口恢复后访客仍回到自己的组。

## Risks / Trade-offs

- [后端以后按 placement 配置了不同清单，前端却仍共用缓存] → 访客会在列表页看到首页的结果（或反过来），后端的按页配置不生效。缓解：规范里写明了共用缓存的前提；后端要按 placement 区分前，先提前端变更改为分开缓存。上线前用 `curl` 核对三个 placement 的返回值相同。
- [缓存期间后端配置或访客所在地区变化] → 已访问过的访客最多 5 分钟后才看到新的广告分配。运营改配置后按 5 分钟生效预期；测试时用 `?ad=` 预览，或清掉 `localStorage` 中的 `winstall_ad_ids`。
- [缓存命中时仍然有占位闪现] → 缓存在挂载后的第一个 effect 里同步读取并立即确定广告，占位只存在于服务端渲染出的那一帧，不会等待网络。
- [曝光量口径变化] → 列表页和详情页开始推送 `ws_ad_impression`，总曝光数会明显上升。报表需要按 `ad_placement` 拆开看。在上线说明中告知数据使用方。
- [版式样式里同时有媒体查询和容器查询] → 维护时容易混淆。缓解：`.strip` / `.card` 的规则集中写在每个版式样式文件的末尾一段，并加注释说明首页为什么不用容器查询。
- [列表卡片放不下更长的新文案] → 卡片不显示副标题，只靠标题。新增广告时，`test/homeBannerAd.test.js` 加一条检查：标题不超过 3 行（按换行计）、总长不超过 60 个字符（现有四条最长 52）；超出时测试失败，需要人工确认卡片效果。
- [广告拦截器按类名隐藏] → 新的组件名和类名不要包含 `banner`、`ad-` 这类常见规则词，沿用 `siteAdSlot`、`slide` 这样的命名，与首页现有做法一致。

## Migration Plan

1. `winstall-api`：不改配置。用 `curl "<api>/ads?placement=home"`、`placement=apps-list`、`placement=app-detail` 核对三者返回的 `adIds` 相同（目前各分组只有 `default`，预期相同）。
2. GTM：确认 `ws_ad_impression` 的触发器和变量没有限定 `ad_placement = home-carousel`；如有限定，加上 `apps-list`、`app-detail`。
3. 前端上线。上线后用 `?ad=<id>` 在 `/apps` 和某个详情页检查四条广告的卡片与横条。
4. 回滚：前端回滚到上一个版本即可恢复 `DonateCard`；后端没有改动。访客浏览器中的 `winstall_ad_ids` 不会被旧前端读取，留着无害。
5. 后端配置改动：上线后若要调整分组，按"最多 5 分钟生效"安排验证。

## Open Questions

- 横条在 375px 宽下的占位高度取多少，实现时按四条广告实测决定，不影响规范和任务拆分。
