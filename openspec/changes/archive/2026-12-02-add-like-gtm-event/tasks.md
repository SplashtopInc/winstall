## 1. 推送函数

- [x] 1.1 在 `utils/gtm.js` 的 `GTM_EVENT` 中登记 `like: "ws_like"`，在 `GTM_FIELD` 中登记 `likeAction: "like_action"`、`likeType: "like_type"`，在 `GTM_VALUE` 中登记 `likeAction`（`like`、`unlike`）和 `likeType`（`app`、`pack`）枚举
- [x] 1.2 在 `utils/gtm.js` 新增 `trackLike({ likeAction, likeType, targetId })`：枚举不合法或 `targetId` 为空时不推送；`app` 写 `app_id`，`pack` 写 `pack_id`，两者不同时出现；不带点赞计数
- [x] 1.3 新增 `test/gtmLike.test.js`，用 Node 原生测试框架覆盖：已同意时字段正确、软件和 Pack 的标识互斥、未同意时不推送、参数非法时不推送、不残留上一条事件的字段

## 2. 接入点赞

- [x] 2.1 在 `hooks/useResourceEngagement.js` 的 `applyLike` 中，返回结果为 `liked === true` 时调用 `trackLike`，`likeAction` 为 `like`；409 分支和请求失败时不调用
- [x] 2.2 在 `hooks/useResourceEngagement.js` 的 `unlike` 中，返回结果为 `liked === false` 时调用 `trackLike`，`likeAction` 为 `unlike`；请求失败时不调用

## 3. 验证

- [x] 3.1 运行 `npm test`，确认测试全部通过
- [ ] 3.2 在本地同意分析后手工验证：软件详情点赞、Pack 详情取消点赞、未登录点赞后登录回来自动完成，三种情况各出现一条 `ws_like`；未同意时都不出现

## 4. 规格同步

- [x] 4.1 归档时把本变更的决策合并到 `openspec/specs/gtm-event-tracking/design.md`，删掉 Non-Goals 中的「收藏」一项，并在 Goals 中加上 `ws_like`
- [x] 4.2 归档时更新 `openspec/specs/gtm-event-tracking/spec.md` 的 Purpose，把点赞加入事件列表
