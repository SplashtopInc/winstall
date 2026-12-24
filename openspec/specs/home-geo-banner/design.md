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
