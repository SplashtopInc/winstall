## Context

`utils/gtm.js` 统一登记事件名、字段和枚举（`GTM_EVENT`、`GTM_FIELD`、`GTM_VALUE`）。它的 `pushGtmEvent` 负责同意检查和清空上一条的字段。现有事件契约见 `openspec/specs/gtm-event-tracking/`。

点赞和取消点赞都只经过 `hooks/useResourceEngagement.js`：

- `applyLike` 发送 `POST /apps|packs/:id/like`。返回 409 时，表示服务端已经是点赞状态，本地只同步状态并重新拉取。
- `unlike` 发送 `DELETE /apps|packs/:id/like`。
- 未登录时，`useRequireAuth` 先打开登录窗口，并以 `like:<type>:<id>` 为 key 暂存意图。登录回来后再自动调用 `applyLike`。

软件详情、已移除软件页和 Pack 详情都使用这个 hook。

## Goals / Non-Goals

**Goals:**

- 点赞与取消点赞的每次成功状态改变，对应一条 `ws_like`。
- 只在 hook 里接入一次，三个页面自动覆盖。

**Non-Goals:**

- 不记录点赞计数，也不记录点赞前后的状态快照。
- 不统计点赞按钮的曝光、悬停，也不统计只打开登录窗口。
- 不统计注册和登录。它们需要把服务端的新用户信号传到前端，另起变更处理。
- 不改点赞接口和计数显示。

## Decisions

### 1. 点赞与取消用同一条事件

推送 `ws_like`，用 `like_action` 区分 `like` 和 `unlike`。

**备选**：分成 `ws_like` 和 `ws_unlike` 两条事件。未采纳。理由和 `ws_share` 合并软件与 Pack 一样：同一张报表里按维度拆开，比两条事件对齐更方便，也方便算净点赞。

### 2. 目标类型沿用分享的互斥字段

`like_type` 为 `app` 或 `pack`。软件写 `app_id`，Pack 写 `pack_id`，不同时写。`app_id`、`pack_id` 直接复用 `GTM_FIELD` 里已有的 key，只新增 `likeAction`、`likeType` 两个字段和对应的 `GTM_VALUE` 枚举。

**备选**：用一个通用的 `target_id`。未采纳，因为现有报表已经按 `app_id`、`pack_id` 维度建立，复用后可以和安装、分享直接关联。

### 3. 在 hook 的成功分支推送，以服务端结果为准

`applyLike` 在拿到 `like.liked === true` 后推 `like`，`unlike` 在拿到 `like.liked === false` 后推 `unlike`。409 分支、请求失败（`like` 为空），以及服务端返回的状态和请求的动作不一致时，都不推送。

登录后自动完成的点赞同样走 `applyLike`，不需要单独处理。

**备选**：在 `LikeButton` 的点击处推送。未采纳，因为点击时还不知道请求是否成功；未登录用户的点击也只是打开登录窗口。

### 4. 推送函数做参数校验

新增 `trackLike({ likeAction, likeType, targetId })`，与 `trackShare` 一样，在枚举不合法或 `targetId` 为空时静默返回，不推送。

## Risks / Trade-offs

- [用户快速连点：点赞、取消、再点赞] → hook 在 `pending` 时会忽略新的点击，所以每次推送都对应一次已完成的请求。连点会产生多条记录，这是符合预期的。
- [登录回来后，Osano 的同意状态可能还没准备好] → Osano 在 `_document.js` 中同步加载，并且早于 GTM，自动点赞发生在 session 就绪之后，所以时序上应该没问题。实现时手工验证一次。
- [现有主 `design.md` 的 Non-Goals 写着不统计收藏] → 归档时要从主设计中删掉这一条，并把本变更的决策合并进去。

## Migration Plan

没有数据迁移。上线后需要在 GTM 容器里为 `ws_like` 配置触发器和 GA4 事件，这不在本仓库范围内。回滚时去掉 hook 中的两处调用即可。
