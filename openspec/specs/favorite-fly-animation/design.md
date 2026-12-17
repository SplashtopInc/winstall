## Context

需求见同目录 `spec.md`，动机见 `openspec/changes/archive/2026-12-17-favorite-fly-animation/proposal.md`。

App 详情（`components/AppDetailView.js`）、Pack 详情（`pages/packs/[id].js`）与下架 App 页（`components/appRemovedView.js`）的收藏按钮都是 `components/LikeButton.js`，点击统一交给 `hooks/useResourceEngagement.js` 的 `onLikeClick`：已收藏时走 `unlike()`，否则走 `useRequireAuth().requireAuth()`。已登录时 `requireAuth` 同步调用 `applyLike`；未登录时打开登录弹窗，登录后由 resume 再次调用 `applyLike`。

顶栏 `components/Nav.js` 吸顶（`position: sticky`）。收藏入口 `NavFavorites` 在已登录时是指向 `/my/favorites` 的 `Link`。≤ 900px 时 `.profile` 整块 `display: none`，收进下拉菜单，由 `.mobileDD` 按钮展开。`.navBtn` 的 `color` 带 `!important`。

## Goals / Non-Goals

**Goals:**

- 一处接入，覆盖所有使用 `useResourceEngagement` 的收藏按钮。
- 不新增依赖，不改收藏请求的时序与结果处理。
- 轨迹计算与落点选择是纯函数，可用 Node 原生测试覆盖。

**Non-Goals:**

- 不给卡片、列表、相关应用等其它点赞入口加动画。
- 不在收藏失败时回滚动画，不在 resume 场景补播。
- 不做顶栏收藏数量角标。

## Decisions

### 1. 在 `onLikeClick` 里触发，而不是在 `applyLike` 成功后

`onLikeClick(event)` 在 `isSignedIn` 且未收藏时先调用 `flyToFavorites(event.currentTarget)`，再调用 `requireAuth()`。

**理由：** 点击即飞，手感最好；`applyLike` 是异步请求，等返回再飞会有明显延迟。只有点击事件才拿得到起点元素，resume 场景没有起点，自然不播。

**备选：** 在 `applyLike` 成功分支里播放。更“准确”，但要把起点元素存进 ref 跨异步传递，且延迟可感知。

### 2. 用 `data-*` 属性标识落点

已登录的收藏 `Link` 带 `data-favorites-target`，`.mobileDD` 按钮带 `data-favorites-fallback`。`resolveFlightTarget` 先找可见的 target，再找可见的 fallback，以 `getBoundingClientRect` 宽高大于 0 判定可见。

**理由：** 不需要跨组件传 ref 或加 Context；下拉菜单展开时 target 可见，收起时自动退到菜单按钮。

**备选：** 通过 Context 注册 Nav 的 ref。改动面更大，且仍需自己判断可见性。

### 3. Web Animations API + 克隆图标

飞行元素是挂在 `document.body` 上的 `position: fixed` 容器，内含克隆自按钮的 `svg`，用 `element.animate()` 播放 `computeFlightKeyframes` 生成的关键帧（二次贝塞尔、17 帧、`easeInOutCubic` 取样，先放大后缩小，末段淡出），`onfinish` 移除并触发落点弹跳。

控制点 `y` 夹在 `≥ 0`：贝塞尔曲线不超出控制点凸包，落点贴近视口顶端时心形也不会飞出屏幕。

**理由：** 不引入动画库；不改 React 渲染树，不引起布局变化。

**备选：** CSS `@keyframes` + CSS 变量。弧线需要两层嵌套元素分别动画 x/y，且起止点仍需 JS 计算，不比 WAAPI 简单。

### 4. 落点颜色动画作用在 `svg` 上

弹跳的 `transform` 作用在落点元素上；强调色作用在其内部 `svg` 的 `color` / `fill`。

**理由：** `.navBtn` 的 `color: … !important` 在层叠中优先于动画值，直接动画按钮颜色不会生效。

## Risks / Trade-offs

- [收藏请求失败时动画已经播完] → 按钮状态本身不变，用户仍能看出未收藏；动画只是装饰，接受这一不一致。
- [页面在后台或被遮挡时动画时间线暂停] → 动画元素会在恢复后播完再移除，不影响功能；`pointer-events: none` 保证不挡点击。
- [Nav 结构调整后 `data-favorites-*` 被删掉] → 找不到落点时静默不播，收藏行为不受影响；单元测试覆盖了无落点分支。
