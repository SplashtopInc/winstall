## Why

现有 GTM 事件只覆盖搜索、安装、分享和广告点击，看不到用户对软件和 Pack 的点赞与取消点赞。点赞是登录后的主要互动之一，需要和分享放在同一套事件里分析：哪些软件、哪些 Pack 被点赞，以及净点赞的变化。

## What Changes

- 新增 GTM 事件 `ws_like`。用户成功点赞或取消点赞一个软件或 Pack 后，推送一条记录。
- 字段：`like_action` 为 `like` 或 `unlike`；`like_type` 为 `app` 或 `pack`；软件带 `app_id`，Pack 带 `pack_id`，两者不同时出现。
- 只在服务端确认状态改变后推送。请求失败、服务端返回 409（已经点过赞）都不推送。
- 未登录用户点赞时先登录。登录回来后自动完成的点赞，在成功后照常推送。
- 沿用现有分析同意门槛：未同意时不推送，事后同意也不补推。
- 推翻现有设计中「不统计收藏」的非目标。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `gtm-event-tracking`：「未取得分析同意时不推送」这条要求逐个列出了事件名，要把 `ws_like` 加进去；新增一条点赞要求，规定 `ws_like` 的字段与排除场景。

## Impact

- **推送函数**：`utils/gtm.js` 在 `GTM_EVENT`、`GTM_FIELD`、`GTM_VALUE` 中登记点赞的事件名、字段和枚举，并新增 `trackLike`。
- **接入点**：`hooks/useResourceEngagement.js` 的点赞与取消点赞成功分支。软件详情（`components/AppDetailView.js`）、已移除软件页（`components/appRemovedView.js`）和 Pack 详情（`pages/packs/[id].js`）都经过这个 hook，不需要逐页改。
- **规格**：`openspec/specs/gtm-event-tracking/spec.md` 与 `design.md`。
- **不涉及**：点赞接口、点赞计数显示、「My Favorites」页面，以及 GTM 容器中的触发器和 GA4 配置。
