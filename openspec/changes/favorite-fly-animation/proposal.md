## Why

在 App 详情页和 Pack 详情页点收藏后，只有按钮自己变色，用户不一定知道收藏去了哪里。让一颗心从按钮飞进顶栏的 “My favorites” 图标，能直接告诉用户：收藏已经放进顶栏那个入口了。

## What Changes

- 已登录用户在 App 详情、Pack 详情点击收藏按钮（未收藏 → 收藏）时，一颗心形从按钮位置沿上拱的弧线飞到顶栏 “My favorites” 图标，途中先放大后缩小、末段淡出。
- 心落到图标上时，图标做一次缩放弹跳，心形短暂染成强调色。
- 取消收藏、未登录点击（会打开登录弹窗）、登录后自动续做收藏时，都不播放动画。
- 窄屏（≤ 900px）下拉菜单收起时，心飞到菜单按钮；菜单展开时飞到菜单里的收藏项。
- 系统开启“减少动态效果”或浏览器不支持 Web Animations 时，不播放动画；收藏行为本身不受影响。
- 动画只是装饰：飞行元素 `aria-hidden`、不拦截鼠标事件，播放完立即移除。

## Capabilities

### New Capabilities

- `favorite-fly-animation`：收藏按钮点击后飞向顶栏收藏入口的动画。

### Modified Capabilities

无。

## Impact

- 新增 `utils/flyToFavorites.js`（轨迹计算、落点选择、动画执行）与 `test/flyToFavorites.test.js`。
- `hooks/useResourceEngagement.js`：`onLikeClick` 接收点击事件，在已登录且未收藏时触发动画。
- `components/Nav.js`：收藏链接加 `data-favorites-target`，窄屏菜单按钮加 `data-favorites-fallback`。
- 无新依赖，公开 URL 不变。
