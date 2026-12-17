## 1. 动画工具（`utils/flyToFavorites.js`）

- [x] 1.1 `computeFlightKeyframes`：按二次贝塞尔弧线生成关键帧，先放大后缩小，末段淡出
- [x] 1.2 `resolveFlightTarget`：优先可见的 `data-favorites-target`，否则可见的 `data-favorites-fallback`，都不可见时返回 null
- [x] 1.3 `flyToFavorites`：克隆按钮内的心形图标，`position: fixed` 飞行，结束后移除并触发落点弹跳
- [x] 1.4 服务端、`prefers-reduced-motion: reduce`、不支持 `Element.animate`、无落点时不执行

## 2. 接入

- [x] 2.1 `hooks/useResourceEngagement.js`：`onLikeClick(event)` 在已登录且未收藏时调用 `flyToFavorites(event.currentTarget)`
- [x] 2.2 `components/Nav.js`：已登录收藏链接加 `data-favorites-target`，窄屏菜单按钮加 `data-favorites-fallback`

## 3. 验证

- [x] 3.1 `test/flyToFavorites.test.js` 覆盖轨迹起止点、弧线、缩放淡出、落点选择、减少动态效果
- [x] 3.2 浏览器中确认 App 详情、Pack 详情桌面宽度下心形飞到顶栏图标并弹跳
- [x] 3.3 窄屏菜单收起时飞到菜单按钮
- [x] 3.4 取消收藏与未登录点击不播放动画（未登录点击已在浏览器验证；取消收藏按代码确认：`unlike()` 分支在触发动画前返回）
