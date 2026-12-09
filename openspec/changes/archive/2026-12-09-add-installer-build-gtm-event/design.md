## Context

动机见 `proposal.md` 的 Why。这里只记录与实现相关的现状。

`POST /api/installer` 的首个响应已经携带了是否复用的全部信息，服务端不需要改动：

| 首个响应 | 含义 |
| --- | --- |
| `200` + JSON + `downloadUrl` | S3 已有产物，直接给预签名下载地址 |
| `202` + JSON + `statusUrl` | S3 没有产物，已触发构建或搭上正在进行的同哈希构建 |
| `200` + `application/octet-stream` | BuilderBase 同步流模式，边构建边回传字节流 |

`utils/downloadInstantInstaller.js` 正好按这三条分支处理，但函数要到轮询结束、下载动作触发之后才 resolve，中间可能耗时 10~60 秒，也可能超时抛错。

`utils/gtm.js` 统一登记事件名与字段（`GTM_EVENT`、`GTM_FIELD`、`GTM_VALUE`），`pushGtmEvent` 负责同意检查，并在每次推送前用 `clearedFields()` 把 `GTM_FIELD` 中登记的字段全部置空。未登记的字段清不掉。

安装包下载只有两个入口：`components/AppDetailView.js` 的单个软件，以及 `components/AppExport/InstallerExport.js` 的一组软件。后者拿不到 Pack 标识，`pack_id` 只在它的父组件 `components/AppExport/ExportApps.js` 里。

## Goals / Non-Goals

**Goals:**

- 让复用率的分母是「构建请求数」，不受后续轮询耗时与用户去留影响。
- 复用现有的 `app_id`、`pack_id`、`app_count` 维度，使这条事件能和安装、分享直接关联。
- 不改动 `ws_app_install` 与 `ws_pack_install`，让两者继续表示「下载动作已触发」。

**Non-Goals:**

- 不区分「S3 未命中且触发了新构建」与「S3 未命中但搭上了正在进行的同哈希构建」。前端看不到这个差别，两者都记为未复用。
- 不记录 Builder 底模版本。它进了内容哈希，但只有服务端知道。
- 不统计浏览器实际把安装包下载完成，代码没有等待这一步的能力。
- 不改服务端路由、S3 与 Redis 的缓存策略。

## Decisions

### 1. 新开事件，而不是给 `ws_app_install` 加字段

推送独立的 `ws_installer_build`。

**备选**：在 `ws_app_install` 与 `ws_pack_install` 上加一个 `installer_cached` 字段。未采纳，理由是分母不同。那两条事件在安装包这条路上是「下载动作已触发」的结果事件，轮询超时和用户中途离开都不会产生记录，而这些丢失只发生在未复用一侧，分子完好、分母缺失，算出来的复用率必然偏高，且偏差大小正好随构建耗时变化——恰恰是最需要观察的那个量。分母错了之后无法靠分组或过滤补回，因为数据没有产生。

### 2. 推送时点定在首个响应，而不是整个流程结束

拿到首个响应、判定出分支的那一刻立即推送。

命中时首个响应约 100 毫秒，未命中时服务端在触发 Builder 后立即返回 `202`，也在秒级，丢失窗口极小。另一个收益是 `page_path` 正确：`pushGtmEvent` 在推送时才读 `window.location.pathname`，而 Next.js 的路由切换不会中断已经发出的 `fetch`，等到流程结束再推，慢构建期间切走的用户会把事件记到另一个页面上。

**备选**：和 `ws_app_install` 一样等流程成功后再推。未采纳，理由同决策 1。

### 3. 按响应分支判定，而不是读 `cached` 字段

服务端在 `200` 命中时会回 `cached: true`，但判定以 `downloadUrl` 是否存在为准。

服务端在 S3 命中、预签名生成失败时会继续往下走去触发构建，这时响应里没有 `downloadUrl`，按分支判定自动记为未复用，与用户实际经历一致。等于把判定点放在出口而不是检查点，不需要额外处理这种情况。

### 4. 用回调交出信号，而不是改返回值

`downloadInstantInstaller` 增加一个可选回调参数，在首个响应判定完成后同步调用一次。

**备选**：让它返回 `{ cached }`。未采纳，因为它要到流程结束才 resolve，返回值天然拿不到早期信号，这与决策 2 冲突。回调也与该文件现有的 `onExportDownload`、`onInstallTracked` 风格一致，并且让 `utils/downloadInstantInstaller.js` 继续不依赖 `utils/gtm.js`。

### 5. 维度沿用互斥的 `app_id` / `pack_id`

软件详情写 `app_id`，生成页与 Pack 写 `pack_id`，不同时写，生成页的 `pack_id` 为 `generate`。与 `ws_share`、`ws_like` 的做法一致。

因此 `InstallerExport` 需要把回调向上透给 `ExportApps`，由后者补上 `pack_id` 与 `app_count` 再调用 `trackInstallerBuild`，与现有的 `reportGtmInstall` 并列。

### 6. 新字段必须登记进 `GTM_FIELD`

`installer_cached` 要登记进 `GTM_FIELD`，否则 `clearedFields()` 清不掉它，推完安装包事件后它会残留到下一条 `ws_search` 上，违反「每条推送只携带该事件的字段」这条既有要求。

## Risks / Trade-offs

- [未同意分析的用户完全不记，这是「已同意用户的复用率」而非全站真值] → 该偏差不随构建耗时变化，看趋势和相对比较不受影响。需要绝对值时另起变更做服务端统计。
- [搭上同哈希构建的请求被记为未复用，使未复用数成为真实构建次数的上界] → 这是前端可观测性的固有边界，在 Non-Goals 中明确，解读时按上界理解。
- [Builder 底模版本升级会让内容哈希全部失效，复用率断崖式下跌] → 前端拿不到版本号，只能按发布日期人工对齐。看板上解读时避开发版当天。
- [`ws_installer_build` 推送后，用户仍可能因为超时或离开而拿不到文件] → 这正是设计意图。用 `ws_app_install` / `ws_pack_install` 与本事件相除得到完成率，再按 `installer_cached` 拆开，可以量出未复用一侧到底损失多少。
- [软件详情的 upgrade 页签也能下载安装包，它与 install 是不同的缓存条目，但事件上没有 `command_type` 可区分] → 本变更不处理，复用率在这两种情况上是混合值。沿用 `ws_app_install` 对 installer 只记 `install` 的既有约定，避免引入和既有报表冲突的新口径。

## Migration Plan

没有数据迁移。上线后需要在 GTM 容器里为 `ws_installer_build` 配置触发器和 GA4 事件，并把 `installer_cached` 注册成自定义维度（布尔值在 GA4 中呈现为 `true` / `false` 字符串），这些都不在本仓库范围内。回滚时去掉两个接入点的回调即可，`utils/gtm.js` 中多出的登记项不会产生推送。
