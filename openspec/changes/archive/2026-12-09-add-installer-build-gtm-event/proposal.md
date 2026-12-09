## Why

安装包（installer）的产物按内容哈希缓存在 S3 上，命中时秒下，未命中要等 Builder 编译 3~10 秒。现在没有任何数据能回答「有多少次下载是直接复用了已有产物」，缓存到底值不值、底模升级后多久回暖，都只能靠猜。

现有的 `ws_app_install` 与 `ws_pack_install` 不能承担这个统计：它们在整个异步流程成功之后才推送，轮询超时和用户中途离开的请求根本不会留下记录，而这些丢失全部集中在「未命中」一侧，用它们做分母会把复用率系统性地算高。

## What Changes

- 新增 GTM 事件 `ws_installer_build`。用户触发安装包下载、站点收到 `/api/installer` 首个成功响应时推送一条，不等轮询结束。
- 字段：`installer_cached` 为真表示首个响应直接给出下载地址（S3 已有产物），为假表示需要构建；`app_count` 为本次软件个数；来自软件详情带 `app_id`，来自生成页或 Pack 带 `pack_id`，两者不同时出现。
- `ws_app_install` 与 `ws_pack_install` 的字段和推送时机保持不变，两者相除即可得到安装包下载的完成率。
- 沿用现有分析同意门槛：未同意时不推送，事后同意也不补推。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `gtm-event-tracking`：「未取得分析同意时不推送」这条要求逐个列出了事件名，要把 `ws_installer_build` 加进去；新增一条安装包构建要求，规定 `ws_installer_build` 的字段、推送时机与排除场景。

## Impact

- **推送函数**：`utils/gtm.js` 在 `GTM_EVENT`、`GTM_FIELD` 中登记事件名与 `installer_cached` 字段，并新增 `trackInstallerBuild`。字段必须登记进 `GTM_FIELD`，否则 `clearedFields` 清不掉，会残留到下一条事件上。
- **信号来源**：`utils/downloadInstantInstaller.js` 判定首个响应属于三条分支中的哪一条，并通过新增的回调参数把结果立即交出去，不改变函数现有的返回值与抛错行为。
- **接入点**：`components/AppDetailView.js`（软件详情，带 `app_id`）、`components/AppExport/InstallerExport.js` 与 `components/AppExport/ExportApps.js`（生成页与 Pack，`pack_id` 只在 `ExportApps` 拿得到，需要向下传一个回调）。
- **规格**：`openspec/specs/gtm-event-tracking/spec.md` 与 `design.md`。
- **不涉及**：`/api/installer` 及其 `status`、`callback` 路由的契约，S3 与 Redis 的缓存策略，`ws_app_install` 与 `ws_pack_install` 的现有字段，以及 GTM 容器中的触发器和 GA4 配置。
