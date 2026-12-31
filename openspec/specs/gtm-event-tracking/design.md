## Context

站点已经加载 GTM，路由完成后推送 `ws_page_loaded`。Osano 在 GTM 片段之前加载。`utils/gtm.js` 用 `GTM_EVENT`、`GTM_FIELD`、`GTM_VALUE` 统一管理事件名、字段和枚举，并在 `Osano.cm.analytics` 不为 `true` 时不写 `dataLayer`。搜索、软件安装、Pack 安装、分享和广告点击在成功动作后调用对应推送函数。点赞与取消点赞都经过 `hooks/useResourceEngagement.js`，软件详情、已移除软件页和 Pack 详情共用这个 hook。安装包构建走 `utils/downloadInstantInstaller.js`，只有软件详情和 `components/AppExport/InstallerExport.js` 两个入口。

事件字段和排除场景以 `openspec/specs/gtm-event-tracking/spec.md` 为准。

## Goals / Non-Goals

**Goals:**

- 六个行为事件（`ws_search`、`ws_app_install`、`ws_pack_install`、`ws_share`、`ws_ad_click`、`ws_like`）各在一次成功动作后出现一条 `dataLayer` 记录。
- `ws_installer_build` 在安装包构建请求的首个成功响应到达时出现一条记录，分母是构建请求数而不是下载完成数。
- 未同意、尚未选择、撤回同意时不推送，也不补推同意前的动作。
- 同一次动作只产生一条对应事件，且不把上一条事件的字段带到下一条。

**Non-Goals:**

- 不在 GTM 容器里配置触发器、GA4 事件代码或自定义维度。
- 不改广告链接上的 `utm_*`。
- 不改其它统计管道，也不把现有导出统计回调挪到剪贴板成功之后。
- 不统计只打开分享卡片、Pack 浏览、广告曝光，也不统计点赞按钮的曝光或只打开登录窗口。
- 点赞记录不带点赞计数。
- 不统计注册和登录。它们需要把服务端的新用户信号传到前端，另起变更处理。
- 不区分「S3 未命中且触发了新构建」与「S3 未命中但搭上了正在进行的同哈希构建」，前端看不到这个差别，两者都记为未复用。
- 不记录 Builder 底模版本，它进了安装包的内容哈希，但只有服务端知道。
- 不统计浏览器是否把安装包下载完成，代码没有等待这一步的能力。

## Decisions

### 1. 同意未明确就视为未同意

分析同意看 `Osano.cm.analytics`。该值为 `true` 时才推送。函数不补推同意之前的动作。

**备选**：动作照常推送，由 GTM 的同意模式决定标签发不发。未采纳，因为未同意时这些事件不应进入 `dataLayer`。

### 2. 搜索等第一页结束再推

在结果页确认这是一次新的合格全局搜索，并且第一页请求已经结束时推 `ws_search`。成功带上结果数，失败不传结果数。不在搜索框按下回车时推。

**备选**：提交瞬间就推。未采纳，因为那时还不能区分失败和零结果。

### 3. 软件安装和 Pack 安装分成两条事件

详情页推 `ws_app_install`。生成页和 Pack 安装抽屉推 `ws_pack_install`。两边都带 `install_action`、`install_format`、`command_type`、`app_count`。软件事件一次一个应用，带 `app_id`。一行 winget 命令的格式是 `command`，并带 `has_version`。`upgrade` 只属于这条命令。Pack 记录带 `pack_id`，不带 `app_id` 和 `has_version`，也不使用 `command` 格式。生成页没有真实 Pack，`pack_id` 固定为 `generate`，用 `app_count` 表示这一批有几个软件。已有 Pack 的 `pack_id` 为该 Pack 的标识。

复制要等剪贴板成功。现有导出统计回调留在原地。同一次「下载并复制」只推一条 `download`。

**备选**：一条 `ws_install` 再用类型区分软件和 Pack。未采纳，因为软件安装和 Pack 安装要分开看。

### 4. 分享用同一条事件

软件和 Pack 都推 `ws_share`。`share_type` 为 `app` 或 `pack`。软件写 `app_id`，Pack 写 `pack_id`，不同时写两个标识。渠道仍是 `link`、`badge`、`x`、`facebook`、`linkedin`。

**备选**：`ws_share_app` 和 `ws_share_pack` 两条事件。未采纳，因为传播要放在同一张报表里按类型拆开。

### 5. 广告在出站链接激活时推

首页轮播位置为 `home-carousel`。`DonateCard` 使用它已有的位置：`apps-list`、`app-detail`、`pack-list`。不改链接上的 `utm_*`。

### 6. 事件名、字段和枚举只在一处定义

`utils/gtm.js` 导出三份注册表：`GTM_EVENT`、`GTM_FIELD`、`GTM_VALUE`。推送函数和页面埋点都引用它们，不在调用点另写一份事件名或枚举字符串。改一个 key 只改注册表。

`GTM_EVENT` 写入 `dataLayer` 的事件名一律带 `ws_` 前缀，例如 `ws_search`、`ws_app_install`。对象 key 仍用 `lowerCamelCase`。字段名不加此前缀。

**备选**：每个调用点直接写 `"ws_search"`、`"home-carousel"` 这类字面量。未采纳，因为事件一多就会和推送函数里的字符串分叉。

### 7. 更换容器不改变契约

事件名和字段不包含容器 ID。以后更换 GTM 容器只替换加载片段中的 ID。

### 8. 点赞与取消点赞用同一条事件

推送 `ws_like`，用 `like_action` 区分 `like` 和 `unlike`。`like_type` 为 `app` 或 `pack`，软件写 `app_id`，Pack 写 `pack_id`，两者不同时出现，和分享的写法一致。`app_id`、`pack_id` 复用已有字段，方便和安装、分享关联。

**备选**：拆成 `ws_like` 和 `ws_unlike` 两条事件，或用一个通用的 `target_id`。未采纳。合在一条事件里可以直接算净点赞；复用已有标识字段，就能沿用现有报表维度。

### 9. 点赞在 hook 的成功分支推送，以服务端结果为准

`useResourceEngagement` 的 `applyLike` 在服务端返回 `liked === true` 后推 `like`，`unlike` 在返回 `liked === false` 后推 `unlike`。以下情况都不推送：409（服务端早已是点赞状态）、请求失败、返回状态与请求动作不一致。未登录用户先登录，回来后自动完成的点赞同样走 `applyLike`，不需要单独处理。

**备选**：在 `LikeButton` 被点击时推送。未采纳，因为点击时还不知道请求是否成功；未登录用户的点击也只是打开登录窗口。

### 10. 安装包构建单独记一条事件，在首个响应时推

安装包的复用情况推独立的 `ws_installer_build`，不在 `ws_app_install`、`ws_pack_install` 上加字段。推送时点定在首个响应判定出分支的那一刻，不等轮询结束，也不等下载动作被触发。

**备选**：在两条安装事件上加 `installer_cached` 字段，等流程成功后随它们一起推。未采纳，理由是分母不同。安装事件在安装包这条路上是「下载动作已触发」的结果事件，轮询超时和用户中途离开都不会产生记录，而这些丢失只发生在未复用一侧，分子完好、分母缺失，算出来的复用率必然偏高，且偏差大小正好随构建耗时变化——恰恰是最需要观察的那个量。分母错了之后无法靠分组或过滤补回，因为数据没有产生。

早推还有一个收益是 `page_path` 正确：`pushGtmEvent` 在推送时才读 `window.location.pathname`，而路由切换不会中断已经发出的 `fetch`，等到流程结束再推，慢构建期间切走的用户会把事件记到另一个页面上。

### 11. 按响应分支判定复用，用回调把信号交出来

`POST /api/installer` 的首个响应已经带齐判定所需的信息，服务端不需要改动：带 `downloadUrl` 的 `200` 记为复用，带 `statusUrl` 的 `202` 和 `application/octet-stream` 的同步流都记为未复用。判定以 `downloadUrl` 是否存在为准，不读响应里的 `cached` 字段——服务端在 S3 命中但预签名生成失败时会继续往下走去触发构建，按分支判定自动记为未复用，与用户实际经历一致。

`downloadInstantInstaller` 用一个可选回调把这个信号同步交出去，而不是放进返回值：它要到流程结束才 resolve，返回值天然拿不到早期信号。回调也与该文件现有的 `onExportDownload`、`onInstallTracked` 风格一致，并让它继续不依赖 `utils/gtm.js`。维度沿用互斥的 `app_id` / `pack_id`，所以 `InstallerExport` 把回调向上透给 `ExportApps`，由后者补 `pack_id` 与 `app_count`。按决策 6，`installer_cached` 同样要登记进 `GTM_FIELD`，否则 `clearedFields()` 清不掉它。

## Risks / Trade-offs

- [GTM 片段仍会在同意前加载，容器里的自动网页浏览标签可能照常触发] → 本变更只约束站点自己推送的事件。容器标签由 Osano 或 GTM 同意设置拦住。
- [复制脚本时 GTM 与现有导出统计的时机不同] → 这是有意的。原有统计仍按原回调，GTM 只代表复制成功。
- [分类页广告的位置值是 `apps-list`] → 与 Apps 列表共用该值。需要拆开时用推送里的 `page_path`。
- [搜索词会进入分析工具] → 只推 trim 后、最多 300 字的词，不推用户标识或令牌。
- [外站分享无法确认用户是否发成功] → `x`、`facebook`、`linkedin` 表示站点打开了分享窗口。
- [点赞连点会产生多条记录] → hook 在 `pending` 时忽略新的点击，每条记录都对应一次已完成的请求。连点产生多条记录符合预期。
- [未同意分析的用户完全不记，安装包复用率是「已同意用户的复用率」而非全站真值] → 该偏差不随构建耗时变化，看趋势和相对比较不受影响。需要绝对值时另起变更做服务端统计。
- [搭上同哈希构建的请求被记为未复用，使未复用数成为真实构建次数的上界] → 前端可观测性的固有边界，解读时按上界理解。
- [Builder 底模版本升级会让内容哈希全部失效，复用率断崖式下跌] → 前端拿不到版本号，只能按发布日期人工对齐，看板上解读时避开发版当天。
- [`ws_installer_build` 推送后用户仍可能因为超时或离开而拿不到文件] → 这正是设计意图。用安装事件与本事件相除得到完成率，再按 `installer_cached` 拆开，可以量出未复用一侧损失多少。
- [软件详情的 upgrade 页签也能下载安装包，它与 install 是不同的缓存条目，事件上没有 `command_type` 可区分] → 复用率在这两种情况上是混合值。沿用 `ws_app_install` 对 installer 只记 `install` 的既有约定，避免引入和既有报表冲突的新口径。

## Migration Plan

没有数据迁移。撤回时去掉各调用点即可（点赞只在 `hooks/useResourceEngagement.js` 中有两处，安装包构建在软件详情与 `components/AppExport/ExportApps.js` 各一处）。`utils/gtm.js` 可以留着，多出的登记项不会产生推送。`ws_installer_build` 的触发器、GA4 事件，以及把 `installer_cached` 注册成自定义维度（布尔值在 GA4 中呈现为 `true` / `false` 字符串），都要在 GTM 容器里配置，不在本仓库范围内。

## Open Questions

无。

---

## 首页广告曝光（add-ad-impression-tracking，2026-12-24）

以下内容来自变更 `2026-12-24-add-ad-impression-tracking`，新增 `ws_ad_impression`。与上文冲突时以本节为准。

### Context

- 埋点集中在 `utils/gtm.js`：事件名、字段、枚举都在注册表里定义（`GTM_EVENT`、`GTM_FIELD`、`GTM_VALUE`），推送统一走 `pushGtmEvent`，它先检查 Osano 的分析同意，再清空上一条事件的字段后推送（见 `openspec/specs/gtm-event-tracking/design.md` 第 1、6 条）。
- 广告点击已有 `trackAdClick`，广告位枚举 `GTM_VALUE.adPlacement` 已包含 `home-carousel`、`apps-list`、`app-detail`、`pack-list`。
- 首页广告由 `components/homeCarousel.js` 渲染：先显示占位，接口返回或超时后才确定广告，确定后不再切换。
- 货架广告由 `components/DonateCard.js` 渲染。本次按用户要求不采集货架广告的曝光，`DonateCard` 不改。

### Goals / Non-Goals

**Goals:**

- 首页广告每次加载记一次曝光，用"`ws_ad_click` 数 / `ws_ad_impression` 数"得到每条广告的点击率，并比较 A/B 两组。
- 实现尽量简单，不新增状态、不触发重渲染。

**Non-Goals:**

- 不做可见曝光（视口内、停留时长、前台）判断。
- 不给事件加实验名、选择来源（接口或兜底）、点击位置等新字段。
- 不改 `ws_ad_click`。
- 不采集货架广告（`apps-list`、`app-detail`、`pack-list`）的曝光。
- 不在仓库里配置 GTM 容器；只列为上线任务。

### Decisions

#### 1. 加载即曝光

- 用户明确要求：广告确定并渲染出来就算一次曝光，即投放次数（served impression）。
- 曾经实现过"至少一半在视口内、连续 1 秒、页面在前台"的可见曝光，后按用户要求改掉。对首页广告来说两种口径差别很小：广告在首屏最上方，绝大多数访问都会看到；差别主要在"后台标签页打开、从未切回"的访问，这类访问现在也会计入。
- A/B 两组用同一口径，组间比较不受影响；只是点击率的绝对值会比可见口径略低。

#### 2. 推送函数 `trackAdImpression`

- 在 `utils/gtm.js` 新增 `GTM_EVENT.adImpression = "ws_ad_impression"` 和 `trackAdImpression({ adId, adPlacement, adProduct })`，字段与 `trackAdClick` 一致；`adId` 为空，或广告位不是 `home-carousel` 时不推；没有 `adProduct` 时用 `adId`。只放行 `home-carousel`，是为了让代码和规范一致，避免以后有人误接货架广告。
- 同意检查、字段清空、`page_path` 都复用 `pushGtmEvent`，所以「未取得分析同意时不推送」「每条推送只携带该事件的字段」自动满足。加载时未同意就不推，之后同意也不补推。

#### 3. hook `useAdImpression`

- `hooks/useAdImpression.js` 接收 `{ adId, adPlacement, adProduct, enabled }`，在 `enabled` 为真且有 `adId` 时，于 effect 中调用一次 `trackAdImpression`。
- 用一个 ref 记住已上报的 `adId`：同一挂载内重渲染不会重复推；开发环境下 React 严格模式重复执行 effect 时也只推一次。离开首页再进入会重新挂载，算新的一次。
- 首页在 `homeCarousel.js` 中调用，`enabled` 为 `status === "resolved" && ad`：占位阶段不推，广告列表为空时组件不渲染广告也不推。接口返回的广告和兜底广告都会走到 `resolved`，所以都会计入。
- 替代方案：在 `useHomeBannerAd` 里选定广告时直接推。那样曝光和渲染解耦（例如组件提前卸载也会推），且 hook 职责变杂，否决。

### Risks / Trade-offs

- [后台标签页、未滚到也算曝光] → 这是"加载即曝光"的定义，报表里应注明口径是投放次数，不是可见曝光。
- [事件量上升] → 每次首页浏览最多一条，量级接近首页浏览数，GA4 可以承受。
- [货架广告仍算不出点击率] → 这是本次有意的取舍；需要时在 `DonateCard` 里调用同一个 hook，并放开 `trackAdImpression` 的广告位限制。
- [GTM 容器没配置] → 事件只进 `dataLayer`，GA4 收不到。tasks 中单独列出，并在验收时用 GA4 DebugView 确认。

### Migration Plan

1. 前端随本变更上线。
2. 有 GTM 权限的人新增 `ws_ad_impression` 的触发器和 GA4 事件标签（参数 `ad_id`、`ad_placement`、`ad_product`、`page_path`），发布容器。
3. 在 GA4 DebugView 中确认事件到达，然后按 `ad_id` 计算"`ws_ad_click` 数 / `ws_ad_impression` 数"。
4. 回滚：回退本变更即可；GTM 中多出的触发器没有事件可触发，不影响其它数据。

### Open Questions

无。

## 三个广告位都推曝光（extend-banner-ads-to-list-and-detail，2026-12-31）

以下内容来自变更 `2026-12-31-extend-banner-ads-to-list-and-detail`。与上文冲突时以本节为准，完整设计见 `openspec/specs/list-detail-ads/design.md`。

- `GTM_VALUE.adPlacement` 只剩 `home-carousel`、`apps-list`、`app-detail`，去掉 `pack-list`；`IMPRESSION_PLACEMENTS` 等于这三个值。
- 曝光由 `components/siteAdSlot.js` 统一调用 `useAdImpression`，每次进入页面只推一条；`useAdImpression` 按"广告 id + 进入次数"去重，在详情页之间跳转算一次新进入。
- 接口返回、按缓存选出、兜底展示的广告都算曝光；`?ad=` 预览不推。
- GTM 容器里 `ws_ad_impression` 与 `ws_ad_click` 的触发器不按 `ad_placement` 过滤。
