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
