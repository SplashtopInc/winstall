## Context

- 首页（`pages/index.js`）用 `getStaticProps` 生成，`components/homeCarousel.js` 只在客户端渲染：挂载前返回 `null`，挂载后由 `hooks/useHomeBannerAds.js` 调用 `utils/pickAd.js` 的 `pickHomeBannerAds`，从 `data/ads.json` 按产品抽 2 条，结果存进 sessionStorage。
- 货架广告（`components/DonateCard.js` → `hooks/useRandomAd.js` → `pickAd` / `buildAdHref`）同样用 `data/ads.json`，但不用其中的 `image`、`banner-bg` 字段。
- `winstall-api` 的 `GET /ads`（见该仓库 `openspec/specs/geo-ads-api/spec.md`）：
  - 用 `geoip-lite` 解析访客国家，按 `config/ads.json` 返回 `{ adIds, placement }`（不再返回 `country`）；
  - 配置按分组写，一组国家共用一份配置；另有保留的 `default` 分组，覆盖没被任何分组列出的国家和解析不出国家的请求（包括本地开发）；
  - 查找顺序是访客所属分组的 `placements[placement]`，没有就用该分组的 `default` 清单；没有 `default` 分组且未命中时返回 `[]`；
  - 响应头是 `Cache-Control: private, no-store`；
  - 设计上由浏览器直接请求，不经过 SSR。

  目前后端配置的 groupA 和 `default` 分组都返回 `["sba_anydesk_alt"]`，所以所有访客（包括本地开发）都会拿到 AnyDesk 那条；前端的列表第 1 条只在接口出错、超时或 id 全不认识时出现。
- `utils/fetchWinstallAPI.js` 在浏览器端从 `<meta name="winstall-api-base">` 读取 API 地址；地址为空时不发请求，直接返回 `response: null`。它的超时读的是 `WINSTALL_API_TIMEOUT_MS`，浏览器里读不到，实际是默认的 15 秒，不能按单次调用设置。
- 两个 demo 是整页快照，每个文件里有多个 iframe，配图以内联 SVG data URI 的形式存在。新版样式就是快照里注入的 `.st-big`、`.st-top`、`.st-bot`、`.st-eyebrow`、`.st-tm` 等规则。

## Goals / Non-Goals

**Goals:**

- 选广告的逻辑写成不依赖 `window` 的纯函数，用 Node 原生测试覆盖命中、跳过未知 id、各种兜底情况。
- 接口慢或挂掉时，banner 在固定时长内一定出现，且出现后不再切换。
- 组件只负责展示一条广告，去掉所有轮播状态。

**Non-Goals:**

- 不改货架广告、`DonateCard`、`pickAd`、`buildAdHref` 的行为。
- 不改 `winstall-api`，也不维护它的 `config/ads.json` 映射。
- 不在本变更中定 UTM 格式、深色模式配色、新的埋点字段（见 Open Questions）。
- 不做 A/B 随机。命中多条时固定取第一个，顺序由后端配置决定。

## Decisions

### 1. 新建 `data/homeBannerAds.json`，字段使用 lowerCamelCase

- 结构是一个数组，顺序有意义，第 1 条兜底。字段：`id`、`product`、`eyebrow?`、`eyebrowIcon?`、`title`、`subtitle`、`cta`、`targetUrl`、`utmCampaign`、`utmContent`、`image`、`imageStatic?`、`trademarkNote?`、`startColor`、`endColor`。
- 不设 `enabled` 字段。要下线一条广告就从列表里删掉；兜底广告就是列表第 1 条，不需要再排除停用项。
- 首批数据从 demo 整理：
  - Remote Access 的 A（`sba-remote-access`）和 B1（`sra_dm_dev_b1`）：两条共用同一张配图，eyebrow 为 “From Splashtop”。
  - AnyDesk 替代的一条：配图用 demo 中的 D 方案（动画配图加静态配图），带商标声明。

  三条的 id 要和后端 `config/ads.json` 中填的 id 完全一致。AnyDesk 那条已和后端对齐为 `sba_anydesk_alt`；三条的 `product` 都定为 `SBA`。
- 为什么不在 `data/ads.json` 里加一个 placement 标记：两份列表的字段几乎不重合（新版没有 `body`、`angle`、`banner-bg`），放在一起只会让每条都带一半用不上的字段，也会让货架的抽签受 banner 数据影响。

### 2. 选择逻辑放进纯函数 `utils/homeBannerAd.js`

- `selectHomeBannerAd(list, adIds)`：`adIds` 不是数组时视为空；按顺序找到第一个在 `list` 中存在的 id 并返回对应广告，找不到就返回 `list[0]`；`list` 为空时返回 `null`。
- `buildHomeBannerHref(ad)`：在 `targetUrl` 上设置 `utm_source=winstall.app`、`utm_medium=referral`，以及该条的 `utmCampaign` / `utmContent`。不复用 `buildAdHref`，因为后者把活动日期写死成了全局的 `CAMPAIGN_DATE`，也要求广告有 `angle` 字段。
- 两个函数都不读 `window`，测试可以直接调用。

### 3. Hook `hooks/useHomeBannerAd.js` 负责请求、超时和“只定一次”

- 状态只有两种：`pending`（显示占位）和 `resolved`（显示选中的广告）。进入 `resolved` 后忽略之后的任何结果，这样就满足“出现后不切换”。
- 用 `fetchWinstallAPI("/ads?placement=home")` 和一个 1500ms 的定时器做 `Promise.race`：
  - 接口先返回：用 `response.adIds` 选广告；`error` 不为空或响应结构不对时，按空清单处理。
  - 定时器先到：直接选列表第 1 条。
- 不中止底层请求，只是丢弃它的结果，避免为了单次超时去改 `fetchWinstallAPI` 的公共行为。
- 组件卸载时用一个标记阻止再调用 `setState`。
- 不使用 sessionStorage。接口本身就声明不缓存，而且选择是确定性的，同一个人重复访问结果一致。
- 1500ms 的取舍：`GET /ads` 只做内存查找，服务端耗时不到 1ms，主要时间花在网络往返上；1.5 秒能覆盖绝大多数正常请求，异常时访客也不会盯着占位太久。如果线上发现超时偏多，再调这个常量。

### 4. 继续沿用 `components/homeCarousel.js` 和 `styles/homeCarousel.module.scss`

- 改为渲染单条广告，删掉 `activeIndex`、自动播放、翻页按钮和 `IconTooltip`。
- 不改文件名，有两个原因：一是 CSS Modules 生成的类名会带上文件名前缀，带 “banner” 的类名更容易被广告拦截器按类名规则隐藏；二是 `ws_ad_click` 的 `ad_placement` 继续用 `home-carousel`，名字前后一致。
- 样式按 demo 的 `.st-big` 规则改写成 module 写法：

  | 视口宽度 | 配图高度 | 布局 |
  |---|---|---|
  | 大于 1360px | 224px | 文字在左、配图在右；文字区最宽约 760px；padding 36px 48px；间距 72px |
  | 不大于 1360px | 206px | 同上 |
  | 不大于 1200px | 188px | 同上 |
  | 不大于 900px | 宽度 100%，最宽 540px | 单列，配图在上；padding 24px 20px |

- 标题字号为 32、30、28、26px，随上表断点递减；副标题颜色为 `#3A4256`。eyebrow 和商标声明的样式照搬 demo。
- 两个 demo 的水平对齐不同（remote-access 居中，AnyDesk 两端对齐），统一采用 remote-access 的居中写法，因为它在 1200–1440px 之间留白更均匀。

### 5. 整个 banner 可点击：CTA 的点击区域铺满 banner

- 用 CTA 的 `::after` 伪元素绝对定位铺满 `article`（`inset: 0`），banner 里仍然只有 CTA 这一个 `<a>`。点击任何位置都是点在这个链接上，`trackAdClick` 也只触发一次。
- 不把整个 `article` 包进 `<a>`：那样链接的无障碍名称会变成整段文字，而且 `<h2>` 放在 `<a>` 里语义不好。也不在 `article` 上加 `onClick` 再 `window.open`：键盘用户用不了，中键、右键「在新标签页打开」也会失效。
- 鼠标悬停在 banner 任意位置时，CTA 呈现和自身悬停一样的样式，提示整块都可以点。
- 代价是标题、副标题的文字没法用鼠标选中复制，广告位上可以接受。

### 6. 占位与 banner 同高

- banner 和占位共用同一个 `min-height`，取值按 `data/homeBannerAds.json` 里最高的文案实测得出：大于 1360px 为 296px，1201–1360px 为 280px，1101–1200px 为 284px，901–1100px 为 308px（这一段文字会换行，比配图高）。实测 900px 以上的各个宽度，三条广告都不超过占位高度，占位替换前后下方内容不移动。
- 以后新增或加长文案时，要重新测量并调整这几个值，样式文件开头的注释里也写了这一点。
- 窄屏（不大于 900px）下文字会换行，高度不固定。占位最小高度取 420px（实测各条广告在 396–464px 之间），配图用固定宽高比（`<img>` 写明 `width`、`height`）来减小位移；窄屏可能有少量位移，这一点在 spec 中只对宽屏做了要求。
- 占位使用该区域的默认底色，带 `aria-hidden="true"`，不显示文字。

### 7. 配图：每条广告一张动画 SVG，可选一张静态 SVG，用 `<picture>` 切换

- 用 `<picture><source media="(prefers-reduced-motion: reduce)" srcset={imageStatic}><img src={image}></picture>` 实现，不需要 JS，也不会先下载动画图再替换。
- 没有 `imageStatic` 的广告只渲染 `<img>`。
- remote-access 的配图本身是静态的，没有 `imageStatic`；AnyDesk 的动画配图只播放一次（5 秒）。
- 素材从 demo 的 data URI 解码后存到 `public/assets/ads/home/`。按知识库要求，文件名不含 “banner”，实际为 `remoteAccessSetup.svg`（15.8KB）、`anydeskAltAnim.svg`（16.6KB）、`anydeskAltStatic.svg`（7.2KB）、`splashtopMark.svg`（1.3KB，eyebrow 图标）。解码后体积已远低于预期，没有再用 SVGO 压缩。

### 8. 删除不再使用的 banner 抽签代码

- 从 `utils/pickAd.js` 删除 `pickHomeBannerAds`、`selectDistinctProductAds`、`BANNER_SESSION_KEY`、`BANNER_AD_COUNT` 及只被它们使用的内部函数，并删除 `test/pickAd.test.js` 中对应的用例。
- 删除 `hooks/useHomeBannerAds.js`。
- `data/ads.json` 中的 `image`、`banner-bg` 字段和 `public/assets/ads/banner_bg_*.svg`、`ad_*.png` 只有旧轮播在用。先用 grep 确认没有其它引用，再一起删除。这一步不改变货架的展示。

## Risks / Trade-offs

- [后端 `default` 分组把所有未列出的国家都指向同一条广告] → 目前所有访客都看到 AnyDesk，Remote Access 两条只在兜底时出现。是否符合预期由后端配置决定，前端不用改；上线前要和后端确认 `config/ads.json` 的配置和上线时间，并确认三条广告的 id 与前端一致。
- [前端列表中没有后端配置的 id] → 跳过该 id，最坏情况是显示兜底广告，不会报错。在 tasks 里加一项人工核对。
- [多一次网络请求，banner 最多晚 1.5 秒出现] → 有同高占位，不会造成布局跳动；这是“不切换广告”换来的代价。
- [动画 SVG 体积较大（demo 中单张约 100KB 以上），会拖慢首屏] → 落地时用 SVGO 压缩，并去掉 demo 内嵌的重复字体和图片数据；目标是单张不超过 60KB，超出则在 tasks 中记录实际大小，由你决定是否接受。
- [广告拦截器隐藏 banner] → 不改类名和文件名，UTM 和素材名都不带 “banner”。占位或 banner 被隐藏只影响这一块，不影响其它板块。

## Migration Plan

1. 后端先部署分组配置版本的 `GET /ads`（含去掉 `country` 的返回格式）。前端只读 `adIds`，先后顺序不影响功能；后端未部署时接口 404，前端显示列表第 1 条。
2. 前端随本变更上线。
3. 之后调整地区与广告的对应关系，只改 `winstall-api` 的 `config/ads.json` 分组配置，重启后生效，前端不用重新发版。
4. 回滚：回退本变更即可，恢复旧轮播。`GET /ads` 不再被调用，对后端没有影响。

## Open Questions

> 以下几项按你的要求暂缓处理。实现前（apply）和归档前（archive）都要再提醒一次。tasks.md 第 6 节有对应的确认项，不勾掉就不算完成。

1. **UTM 格式和素材命名（暂缓第 3 项）**
   - 每条广告的 `utmCampaign` 和 `utmContent` 最终取什么值？两个 demo 都和知识库 `.ai/knowledge/SPLASHTOP_AD_CREATIVES.md` §2 的规则不一致：
     - `utm_content=home-banner` 含有 “banner”；
     - `2612_DEV_EN_Winstall_SRA_AnyDeskAlt` 不符合 `YYMMDD_WW_WW_EN_Winstall_{Product}_{Angle}`；
     - 产品码已定为 `SBA`（与知识库一致），但 `2612_DEV_EN_Winstall_SRA_AnyDeskAlt` 里仍是 `SRA`。

     实现时先用占位值，`utmContent` 为 `home-a`、`home-b1`、`home-anydesk`，`utmCampaign` 照抄 demo，等市场确认后只改数据。
   - id 的写法不统一：`sba-remote-access` 用连字符，`sra_dm_dev_b1`、`sba_anydesk_alt` 用下划线，`sra_dm_dev_b1` 的前缀也还是 `sra`。要改的话前后端一起改。
   - 是否保持“每条写完整串”的做法，还是改回由代码按规则拼接？目前按完整串设计。如果改成拼接，只影响 `buildHomeBannerHref` 和数据字段，spec 不变。
2. **深色模式和埋点（暂缓第 4 项）**
   - 深色主题下 banner 用什么底色和文字色？demo 写死了 `#3A4256`、`#4F5B6B` 等颜色。现在的轮播也没有深色样式，所以本变更暂时在两种主题下都使用浅色渐变。
   - `ws_ad_click` 要不要带上 `country`？要不要增加曝光事件？这两项会修改 `gtm-event-tracking`，需要另开变更。

---

## 按版式渲染与 A/B 分组（home-ad-layouts，2026-12-24）

以下内容来自变更 `2026-12-24-home-ad-layouts`，在上文 Geo 首页广告的基础上增加了版式、A/B 分组和兜底分组。与上文冲突时以本节为准。

### Context

- 首页广告位由 `components/homeCarousel.js` 渲染，`hooks/useHomeBannerAd.js` 负责请求 `GET /ads?placement=home`（1500ms 超时）并调用 `utils/homeBannerAd.js` 的纯函数 `selectHomeBannerAd(list, adIds)` 选广告。选中后状态不再变化。
- 广告数据在 `data/homeBannerAds.json`，构建时打包进前端，所以改广告本来就要发版；后端只决定"哪个地区返回哪些 id"。
- 现有布局只有一种（左文右图、浅色渐变），对应 `home-geo-banner` 中的 `classic` 版式。桌面断点下占位和 banner 共用 `--slot-min-h`（>1360px 296px，1201–1360px 280px，1101–1200px 284px，901–1100px 308px），≤900px 为单列，占位最小 420px。
- 新版式的设计稿在 `.demo/sra-hero-concepts.html`：E = `hereThere`，C = `fpsHud`，G = `billCut`。设计稿按 1200×300 的固定画布绘制，配图全部是 HTML/CSS，没有位图。
- `home-geo-banner` 目前只存在于未归档的 `geo-home-banner-ads` 变更中，本变更的 MODIFIED 以它为基础，所以实现前必须先归档它。

### Goals / Non-Goals

**Goals:**

- 增加新版式只需"写一个版式组件 + 在数据里加一条"，链接、追踪、角标、占位、尺寸都不用在版式组件里重复。
- A/B 分组逻辑写成不依赖 `window` 的纯函数，用 Node 原生测试覆盖；浏览器存储的读写集中在 hook 里，并能容忍存储不可用。
- 新版式在宽屏下与占位同高，不引入布局位移。

**Non-Goals:**

- 不新增曝光事件，不改 `ws_ad_click` 的字段（见 Open Questions）。
- 不做深色模式。
- 不改 `winstall-api`，也不维护它的分组配置。
- 不支持权重分流：同一实验内各组等概率。
- 不按地区替换 `hereThere` 的城市名（写死在 `creativeContent.js` 里，Tokyo / Austin），以后需要时再加。

### Decisions

#### 1. 外壳 + 版式组件，按 `layout` 分发

- `components/homeCarousel.js` 保留为外壳，负责：`<section aria-label="Sponsored">`、占位、按 `layout` 查找版式组件、CTA 链接（`rel="sponsored noopener"`、`target="_blank"`、`href` 由 `buildHomeBannerHref` 生成）和 `trackAdClick`。
- 外壳把一个已经接好链接和点击上报的 `<AdCta>` 传给版式组件，版式组件只决定 CTA 放在哪里、用什么配色，不自己写 `<a>`。这样 `ws_ad_click` 和"全 banner 可点"只有一份实现。
- 版式组件放在 `components/homeAds/`：`classicAd.js`（从现有 `homeCarousel.js` 抽出，展示不变）、`hereThereAd.js`、`fpsHudAd.js`、`billCutAd.js`，以及公共的 `fromSplashtopTag.js`（角标）。样式放在 `styles/homeAds/` 下同名的 `*.module.scss`。按项目规则使用 lowerCamelCase 文件名，文件名和类名都不含 "banner"。
- 版式表 `HOME_AD_LAYOUTS` 定义在 `utils/homeBannerAd.js`，只是一组字符串，供选择逻辑判断"版式是否认识"；组件映射在外壳里，避免纯函数引入 React。
- 替代方案：
  - 把视觉写成配置字段（渐变、坐标、动画时长）：这几个版式差异太大，配置会变成"用 JSON 写 CSS"，否决。
  - 把配图导出成动画 SVG，沿用现有 `classic` 的 `<img>`：标题、副标题、CTA 要作为真实文字供读屏读出，且城市名、参数这些插画文字也要和文案一起被测试校验，放进 SVG 就做不到；而且 `hereThere` 的夜昼背景铺满整个 banner，不是一张右侧配图能表达的，否决。
  - 用 `next/dynamic` 按需加载版式：目前只有 4 个版式，代码量小，按需加载会在 1.5 秒的占位之后再多一次请求，得不偿失。以后版式超过 6 个再考虑。

#### 2. 数据结构

在现有字段上增加：

- `layout?`：`classic`（缺省）| `hereThere` | `fpsHud` | `billCut`。
- `experiment?`：实验名，字符串。
- 数据只放"每条广告自己的、会单独改的"内容：选择与追踪字段（`id`、`product`、`layout`、`experiment`、`targetUrl`、`utmCampaign`、`utmContent`）和文案（`title`、`subtitle`、`cta`、`trademarkNote`）。`classic` 是通用版式，换一张配图、一组底色就能出一条新广告，所以它的视觉参数（`image`、`imageStatic`、`startColor`、`endColor`）留在数据里；当前只有 `sba_anydesk_alt` 使用它，仍保留为通用版式，方便以后不写代码就加广告。
- 只服务一条广告的版式，其插画里的固定文字随设计一起改，放在 `components/homeAds/creativeContent.js`：`HERE_THERE_PLACES`（两地城市和时间）、`FPS_HUD_STATS`（三项参数）、`BILL_CUT_STAMP`（印章文字）。写成普通 JS 常量而不是写进 JSX，是为了让 Node 测试能读到它们。
- 强调句不再单独成字段：标题里用 `\n` 分行，`hereThere` 和 `billCut` 把多行标题的最后一行高亮（`components/homeAds/accentTitle.js`）。这样 `sba_bill_cut` 与 `sba_anydesk_alt` 的标题去掉换行后完全相同。
- 两条测试守住拆分后的一致性：`sba_home_ab_2` 两组的标题、副标题、CTA、商标声明忽略空白后必须相同；插画文字（城市名、"50%"、"Guaranteed"、三项参数）必须出现在对应广告的标题或副标题里。以后改文案时如果忘了改插画，测试会失败。
- 删除了已没有地区投放的 `sra_dm_dev_b1`。

新增 3 条（id 为暂定值，要和后端 `config/ads.json` 一致后再定稿）：

| id | 版式 | 实验 | 投放 |
|---|---|---|---|
| `sba_here_there` | `hereThere` | `sba_home_ab_1` | 后端 `default` 分组 |
| `sba_fps_hud` | `fpsHud` | `sba_home_ab_1` | 后端 `default` 分组 |
| `sba_bill_cut` | `billCut` | `sba_home_ab_2` | 后端 `groupA` 分组 |

现有的 `sba_anydesk_alt`（`classic`）也加入 `sba_home_ab_2`，和 `sba_bill_cut` 组成第二个 A/B：两条文案完全相同，只比较版式。

- 文案取自设计稿；`sba_bill_cut` 的标题、副标题、CTA、商标声明照抄 `sba_anydesk_alt`。
- 产品码都是 `SBA`。`utmCampaign` 按 `.ai/knowledge/SPLASHTOP_AD_CREATIVES.md` §2 的规则写死完整串，不在代码里拼接（首页广告从 Geo 变更起就是这样，货架广告仍由 `buildAdHref` 拼接）：

  | 广告 | `utmCampaign` | `utmContent` |
  |---|---|---|
  | `sba_here_there` | `261224_WW_WW_EN_Winstall_SBA_HereThere` | `home-1` |
  | `sba_fps_hud` | `261224_WW_WW_EN_Winstall_SBA_FpsHud` | `home-2` |
  | `sba_anydesk_alt` | `261224_WW_WW_EN_Winstall_SBA_AnyDeskAlt` | `home-3` |
  | `sba_bill_cut` | `261224_WW_WW_EN_Winstall_SBA_BillCut` | `home-4` |

  - `261224` 是暂定的开始日期（这组广告定稿的日期）。规则要求是"投放开始日期，投放期间不变"，如果实际上线日期不同，上线时只改这四个串的前 6 位。
  - 同一实验的两组用不同的 Angle 标签，Splashtop 侧单看 UTM 就能区分 A/B 两组。
  - 测试会检查每条广告的 `utmCampaign` 符合格式、产品码与 `product` 一致、四条互不相同。
- 列表只保留 4 条，顺序为 `sba_here_there`、`sba_fps_hud`、`sba_anydesk_alt`、`sba_bill_cut`。原兜底广告 `sba-remote-access` 按用户要求删除；第 1 条属于 `sba_home_ab_1`，所以接口失败时访客在夜昼和帧数之间分组，而不是固定看到某一条，A/B 数据不会因为兜底而偏向一组。代价是 groupA 的访客在接口失败时会看到 `sba_home_ab_1` 的广告，并被记入该实验。它的配图 `public/assets/ads/home/remoteAccessSetup.svg` 已无引用，一并删除；`openspec/specs/home-geo-banner/design.md` 中提到它的是 Geo 变更当时的记录，不改。
- 广告 3 用新 id 而不是直接给 `sba_anydesk_alt` 换版式：用户的说法是"新增三个广告"，保留 `sba_anydesk_alt` 也正好让它成为第二个 A/B 的对照组。

#### 3. 选择逻辑：纯函数 + 注入随机数和已存分组

`utils/homeBannerAd.js` 中：

- `selectHomeBannerAd(list, adIds, { storedArms, random })` 返回 `{ ad, arm }`：
  1. 过滤出"本地存在且 `layout` 在 `HOME_AD_LAYOUTS` 中"的命中项，保持 `adIds` 顺序并去重。
  2. 没有命中（兜底）：看 `list[0]`。它不属于实验就返回它，`arm: null`；属于实验 X 就把列表中所有属于 X 的广告作为候选，按第 4 步选。
  3. 第一个命中项没有 `experiment`：返回它，`arm: null`。
  4. 第一个命中项属于实验 X：候选为命中项中所有属于 X 的广告。`storedArms[X]` 在候选中就用它；否则用 `random()` 等概率选一个。返回 `arm: { experiment: X, adId }`。
- `random` 默认 `Math.random`，`storedArms` 默认 `{}`，函数本身不读 `window`，测试直接注入。
- 旧签名 `selectHomeBannerAd(list, adIds)` 的调用方只有 hook，一起改，不保留兼容层。

#### 4. 分组记录存在 `localStorage`

- 键：`winstall_home_ad_arms`，值：`{"sba_home_ab_1": "sba_fps_hud"}` 这样的 JSON 对象。键名不含 "banner"。
- hook 在接口返回后读取（解析失败视为 `{}`），选完若 `arm` 不为空就写回（只改该实验的那一项）。读写都包在 `try/catch` 里，失败时按本次结果展示。
- 每次都读取记录（包括超时和接口出错），因为兜底也可能落进实验；选出的 `arm` 和记录不同时才写回。
- 为什么用 `localStorage` 不用 `sessionStorage`：A/B 要求同一个人多次访问看到同一组，会话级存储每次新开标签页就会重新分组。
- 为什么不用 cookie：分组只在浏览器里用，不需要随请求发给服务器；也避免为一个分组值去调整 cookie 同意流程。
- 隐私：只存实验名和广告 id，与 winstall 现有的 `winstall_ad_id`（sessionStorage）性质相同，不含用户标识。

#### 5. 尺寸：配图用容器单位，跟随配图框缩放

- 设计稿是 1200×300 的固定画布。实现时，每个版式的配图放在一个固定宽高比的配图框里（`hereThere`、`fpsHud` 为 2:1，`billCut` 为 1.4:1），配图框设 `container-type: size`，框内所有尺寸用 `styles/homeAds/_artUnits.scss` 的 `art($px)` 写成 `cqh`（以 300px 高为基准）。这样配图随配图框整体缩放，又不需要按断点维护缩放系数。
  - 没用 `transform: scale()`：缩放系数要按断点写死，而且被缩放的元素仍占原尺寸，宽度不好控制。
- 配图框贴在 banner 右下角，宽度取 `min(槽位高度 × 宽高比, 上限)`（`hereThere`、`fpsHud` 上限 52%，`billCut` 上限 40%）。实测槽位宽度为 1300 / 1200 / 1050 / 924 / 820px（视口 ≥1440 / 1300 / 1150 / 1024 / 920），在窄的桌面宽度下由百分比上限生效，给文字留足空间。文字区的 `max-width` 用同一个公式扣掉配图框宽度。
- 文字区不缩放。标题比 `classic` 大，按断点为 40/36/32/28/26px，这是新版式抓眼球的主要来源；副标题 16/15px。
- 实测（1440、1300、1150、1050、920、905px）三个新版式的 banner 高度都等于当前的 `--slot-min-h`，没有超出，占位替换时不会位移。以后加长文案后要重测；超出时优先缩短文案，最后才调大 `--slot-min-h`（调大会影响所有版式和占位）。
- `hereThere` 的夜空（渐变和星星）画在版式根元素上，白天区域是根元素上一个与配图框同宽、贴右侧的斜切层，所以白天区域总是铺满 banner 高度。≤900px 时配图框移到文字上方，改用配图框内部的同一条斜切，文字在下方的夜空里。

#### 6. 动画只用 CSS，并统一处理"减少动画"

- `hereThere`：弧线上的光点循环移动。用一条 `pathLength="100"` 的路径加零长度虚线和圆头画出光点，动画改 `stroke-dashoffset`，光点随 SVG 的 viewBox 一起缩放（没用 `offset-path`，因为它的路径坐标不跟着容器缩放）。
- `fpsHud`：帧数在 59/60 之间跳动；鼠标指针用百分比位置在画面内循环移动，随画面缩放。
- `billCut`：剪刀下移 → 右半张掉落 → 印章落下，总时长约 2.6 秒，全部 `animation-fill-mode: forwards`，只播一次。
- 每个版式的样式都包含 `@media (prefers-reduced-motion: reduce)`：关闭动画，并直接把元素设为最终状态（`billCut` 隐藏右半张、剪刀和剪切线，直接显示印章；`fpsHud` 固定显示 60、指针不动；`hereThere` 光点停在显示器一端）。不依赖"把动画时长设为 0"的通用写法，避免最终状态取决于浏览器的实现细节。
- 大部分动画只改 `transform`、`opacity` 和 `stroke-dashoffset`。例外是 `billCut` 剪刀的 `top` 和 `fpsHud` 指针的 `left`/`top`：都是配图框内的小元素，重排范围只在配图框内，可以接受。

#### 7. 悬停样式只跟随按钮本身

- 整块可点击靠 CTA 的 `::after` 铺满 banner，所以链接的 `:hover` 在 banner 任何位置都成立。用户不希望鼠标落在空白处时按钮就变成悬停态。
- 外壳在 CTA 上监听 `mousemove` / `mouseleave`，用 CTA 自身的 `getBoundingClientRect()`（不含 `::after`）判断指针是否在按钮上，并切换 `data-pointer-on-cta` 属性；各版式的按钮悬停样式改为 `[data-pointer-on-cta]` 和 `:focus-visible`。只改 DOM 属性、不触发 React 渲染。
- 替代方案：另放一个不可聚焦的整块链接负责点击，CTA 单独负责悬停。这样 banner 里会有两个 `<a>`，违反"只有一个链接"的要求，否决。
- 按钮悬停时不能用 `transform`：带变换的元素会成为其绝对定位后代的包含块，`::after` 会缩回按钮大小，悬停随即消失又出现，造成闪烁。
- 广告外层用 `<div>` 而不是 `<article>`：`base.scss` 对 `article a` 加了紫色下边框和悬停半透明，对 `article h2/p` 也有样式，会漏进广告。

#### 8. 角标

- `fromSplashtopTag.js` 渲染左上角角标：白底小方块里的 `assets/ads/home/splashtopMark.svg` 加文字 "From Splashtop"。图标 `alt=""`，文字可被读屏读出。
- 所有版式都渲染角标，保证 `sba_home_ab_2` 两组在角标上也一致。`tone="light"` 给 `classic` 的浅色渐变用（深色字、浅灰底），默认 `dark` 用在深色版式上。`classic` 窄屏的顶部内边距加到 44px，避免角标压住上方配图。`classic` 原有的 eyebrow（标题上方的 "From Splashtop" 小字）已删除：没有广告在用，而且和角标重复。测试会拒绝数据里再出现 `eyebrow` / `eyebrowIcon`。
- 外层 `<section aria-label="Sponsored">` 和 CTA 的 `rel="sponsored"` 保持不变：前者告诉读屏软件这是广告位，后者告诉搜索引擎这是付费链接，二者与视觉角标是两回事。

### Risks / Trade-offs

- [只比较点击数，A/B 结论精度有限] → 分组是等概率随机、且每人固定一组，两组的曝光量期望相等，点击数可以直接比较；需要更精确的点击率时，再另开变更加曝光事件。
- [接口失败时兜底广告计入实验数据] → 兜底固定展示列表第 1 条，不在它所属的实验内分组，也不读写分组记录（见 `list-detail-ads` 设计第 11 条）。分到同一实验另一组的访客在故障期间会看到第 1 条，这部分曝光计入第 1 条；分析实验时可以按需排除兜底期间的数据。接口恢复后访客仍回到自己的组。
- [后端同时返回实验广告和非实验广告时，顺序决定结果] → 规则是"看第一个命中项"：第一个属于实验才分组，否则直接展示它。后端配置时要注意顺序，tasks 中有一项与后端核对。
- [`fpsHud` 和 `hereThere` 的循环动画持续占用少量渲染] → 只动 `transform`/`opacity`，由合成线程处理；需要时可以在 banner 离开视口时暂停，本变更暂不做。
- [新版式文案变长导致超出占位高度] → 第 5 条的实测要求；`styles/homeCarousel.module.scss` 开头的注释同步说明新版式也受这个约束。
- [深色主题下深色版式的外圈与页面融为一体] → 不做深色模式是已确认的决定；`hereThere`、`fpsHud`、`billCut` 都有圆角和自己的背景，深色页面上依然能看出边界。
- [`billCut` 的 "50% cheaper ... guaranteed" 属于比价承诺] → 文案沿用已上线的 `sba_anydesk_alt`，上线前仍需市场和法务确认。

### Migration Plan

1. 先归档 `geo-home-banner-ads`，让 `home-geo-banner` 进入 `openspec/specs/`。
2. 前端随本变更上线。上线时后端可能还没配置新 id：此时访客看到的和现在一样，不受影响。
3. 后端在 `config/ads.json` 的 `default` 分组配置 `["sba_here_there", "sba_fps_hud"]`，在 `groupA` 分组配置 `["sba_anydesk_alt", "sba_bill_cut"]`，重启后生效。建议写在各分组的 `placements.home` 下而不是分组的 `default` 下，避免其它广告位拿到首页专用的 id。同一分组里不要混放两个实验的 id：前端按第一个命中项决定用哪个实验。
4. 回滚：后端把分组改回旧 id 即可停止投放新版式，不用发版；需要撤掉代码时回退本变更，`localStorage` 里残留的分组记录不会被读取，也不影响其它功能。

### Open Questions

- 实际上线日期若不是 `261224`，上线时改 `utmCampaign` 的日期段；只改数据，不影响 spec 和实现。
- 是否新增广告曝光事件，以及 `ws_ad_click` 是否带上实验名：会修改 `gtm-event-tracking`，如需要另开变更。
- 3 条新广告的最终 id 待和后端核对；改 id 只影响数据和测试用例里的字面量。

## 三个广告位共用（extend-banner-ads-to-list-and-detail，2026-12-31）

以下内容来自变更 `2026-12-31-extend-banner-ads-to-list-and-detail`。与上文冲突时以本节为准，完整设计见 `openspec/specs/list-detail-ads/design.md`。

- `data/homeBannerAds.json` 是站内唯一的广告列表，首页、Apps 列表页、App 详情页共用；`data/ads.json`、`DonateCard`、`useRandomAd`、`pickAd` 已删除。
- `hooks/useHomeBannerAd.js` 由 `hooks/useSiteAd.js`（`useSiteAd(slotKey, visitKey)`）取代，渲染由 `components/siteAdSlot.js` 负责；广告位描述集中在 `utils/homeBannerAd.js` 的 `AD_SLOTS`。
- 数据里的 `utmContent` 改为编号 `utmVariant`，`utm_content` 由广告位前缀拼出：`home-N`、`apps-list-N`、`app-detail-N`。
- 接口结果存在 `localStorage` 的 `winstall_ad_ids`（`{ adIds, at, placement }`），三个广告位共用，写入后 5 分钟有效、不续期；只缓存成功结果，超时后才到的成功结果也缓存。前提是后端对三个 placement 返回相同结果。
- 兜底改为固定展示列表第 1 条，不再在它所属的实验内分组，也不读写 `winstall_home_ad_arms`；上文第 223、233、272 行附近关于"兜底分组"的描述不再适用。
