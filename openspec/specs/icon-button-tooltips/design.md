## Context

需求见同目录 `spec.md`，动机与覆盖范围见 `openspec/changes/archive/2026-12-22-icon-button-tooltips/proposal.md`。

顶栏提示（`styles/nav.module.scss` 的 `.navTooltip`）是纯 CSS 方案：提示元素以 `position: absolute` 放在按钮旁边，由父元素的 `:hover` / `:focus-within` 显示。顶栏没有裁切容器，所以这样做没问题。本次要覆盖的按钮所处环境不同：

- 首页轮播 `.carousel` 设置了 `overflow: hidden`，翻页按钮在其内部。
- 底部选择栏展开后的 App 列表设置了 `overflow-y: auto`，移除按钮在滚动容器里。
- 添加 App 弹窗的面板设置了 `overflow: hidden`。
- 选择栏和回到顶部按钮都贴着视口底部，提示放在下方会超出屏幕。

另外，⋮ 菜单和分享按钮点击后会在按钮下方展开菜单（按钮带 `aria-expanded`），提示不能盖住菜单。页面上现有 `z-index` 最高为 1100。

## Goals / Non-Goals

**Goals:**

- 一个通用组件覆盖全部 11 个按钮，各处只需包一层并传入文案。
- 提示不被祖先容器裁切，不超出视口。
- 视觉与顶栏提示一致（尺寸、圆角、边框、阴影、字号、过渡）。
- 不新增依赖；定位计算是纯函数，可用 Node 原生测试覆盖。

**Non-Goals:**

- 不把顶栏现有的 `.navTooltip` 迁移到新组件；两者视觉一致即可，迁移可以以后单独做。
- 不为提示增加显示延迟；与顶栏保持一致，立即显示。

## Decisions

### 1. 提示通过 portal 渲染到 `document.body`，用 `position: fixed` 定位

新增 `components/iconTooltip.js`。打开时用 `createPortal` 把提示渲染到 `document.body`，根据按钮的 `getBoundingClientRect()` 计算 `top` / `left`，`z-index` 设为 1200，高于现有所有层（含弹窗）。

**理由：** 轮播、选择栏列表、弹窗面板都会裁切子元素，绝对定位的提示会被截掉；portal 到 `body` 后不受任何祖先的 `overflow` 影响。

**备选：**
- 沿用顶栏的纯 CSS 方案：实现最简单，但在上述三处会被裁切，要逐处改容器的 `overflow`，会影响原有布局。放弃。
- 引入 `@floating-ui/react` 等定位库：功能完整，但为一个简单的“下方优先、放不下翻到上方、左右收进视口”增加依赖不值得。放弃。

### 2. 定位逻辑抽成纯函数 `utils/iconTooltipPosition.js`

输入按钮矩形、提示尺寸、视口尺寸和首选方向（`bottom` 默认，或 `top`），输出 `top`、`left` 和实际方向。规则：

1. 水平方向与按钮中心对齐。
2. 按首选方向放置，间距 8px；放不下时翻到另一侧。
3. 水平方向收进视口，左右各留 8px。

选择栏内的按钮和回到顶部按钮首选 `top`，其余用默认的 `bottom`。

**理由：** 纯函数不依赖 DOM，可以在 `test/` 下用 `node --test` 覆盖翻转与收边的各种情况。

### 3. 组件用一层 `<span>` 包住按钮，而不是 `cloneElement`

用法为 `<IconTooltip label="Share">{button}</IconTooltip>`。组件渲染一个 `display: inline-flex` 的 `<span>`，在其上监听指针与焦点事件（React 的 `onFocus` / `onBlur` 会冒泡），并以它的第一个子元素作为定位锚点。`LikeButton` 在组件内部自己包一层，调用方不用改。

**理由：** `cloneElement` 需要子组件转发 `ref` 和事件属性，`LikeButton` 等函数组件都没有转发，改造面更大，也更容易漏。包一层 `<span>` 对所有按钮都适用。

**代价：** 多一层元素可能影响父级的 flex 布局或 `> button` 这类子选择器，实现时要逐处核对（见风险）。

### 4. 显示与隐藏的时机

- `pointerenter` 且 `pointerType === "mouse"` 时显示，`pointerleave` 时隐藏。触屏和手写笔点按不会出现提示。
- `focus` 时，只有按钮匹配 `:focus-visible` 才显示，`blur` 时隐藏。这样鼠标点击后不会因为按钮获得焦点而留下提示，键盘 Tab 进来时会显示。
- 按 `Escape` 隐藏。
- 组件接受 `suppressed` 属性，为真时不显示。⋮ 菜单、Pack 选项和分享按钮传入各自的菜单展开状态，菜单展开时提示隐藏。
- 显示期间监听 `scroll`（捕获阶段）与 `resize`，发生时直接隐藏，避免 `fixed` 定位后位置过时。

**备选：** 用 `@media (hover: hover)` 区分设备。混合设备（带触屏的笔记本）上判断不准，按每次指针的 `pointerType` 判断更精确。

### 5. 提示对读屏隐藏，文案与无障碍名称同源

提示元素带 `role="tooltip"` 和 `aria-hidden="true"`，不加 `aria-describedby`。按钮的 `aria-label` 已经是同一段文案，再关联会被读两遍。各处把同一个字符串同时传给 `aria-label` 和 `label`，保证两者始终一致；点赞按钮两者都随 `liked` 变化。

### 6. 样式独立成 `styles/iconTooltip.module.scss`

数值照搬 `.navTooltip`：最小高度 32px、内边距 6px 12px、圆角 8px、`var(--main-bg)` 背景、`var(--nav-border)` 边框、同款阴影、13px / 600 字重、`pointer-events: none`、0.2s 透明度与位移过渡。位移方向随实际方向变化：在下方时从上往下滑入，在上方时从下往上滑入。

### 7. 回到顶部改为 `<button type="button">`

保留 `id="btnTop"` 和 `.backToTop` 类名，现有滚动脚本按 id 切换 `display`，不用改。按钮补上 `aria-label="Go to top"`，样式里重置按钮默认的边框、内边距和字体。`.backToTop` 现在写着 `outline: none`，改为只在非 `:focus-visible` 时去掉轮廓，键盘聚焦时保留可见的焦点框。

## Risks / Trade-offs

- [包裹的 `<span>` 改变布局或让子选择器失效] → 实现时逐处检查父级样式；必要时把父级里对按钮的选择器改为同时匹配包裹层，并在浏览器中逐个确认布局不变。
- [提示用 JS 计算位置，首次显示时还不知道提示尺寸] → 先以 `visibility: hidden` 渲染测量，在 `useLayoutEffect` 中算出位置后再显示，避免闪烁。
- [点赞按钮请求进行中为 `disabled`，禁用的按钮不触发指针事件] → 请求很短，这段时间不出提示可以接受；监听放在外层 `<span>` 上，恢复可用后正常显示。
- [顶栏和新组件是两套实现，以后可能样式漂移] → 视觉数值在设计中写明照搬；后续可以单独做一次迁移，让顶栏也用新组件。
