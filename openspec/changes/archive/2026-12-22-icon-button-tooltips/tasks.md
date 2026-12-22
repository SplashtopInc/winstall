## 1. 定位计算（`utils/iconTooltipPosition.js`）

- [x] 1.1 实现纯函数：输入按钮矩形、提示尺寸、视口尺寸和首选方向，输出 `top`、`left` 和实际方向；水平居中，间距 8px，放不下时翻到另一侧，左右收进视口并各留 8px
- [x] 1.2 新增 `test/iconTooltipPosition.test.js`，覆盖：默认在下方、下方放不下翻到上方、首选上方时放不下翻到下方、靠左和靠右边缘时收进视口

## 2. 通用组件（`components/iconTooltip.js` 与 `styles/iconTooltip.module.scss`）

- [x] 2.1 样式照搬 `.navTooltip` 的数值，`position: fixed`、`z-index: 1200`、`pointer-events: none`，滑入方向随实际方向变化
- [x] 2.2 组件用 `inline-flex` 的 `<span>` 包住子元素，接收 `label`、`placement`、`suppressed`
- [x] 2.3 `pointerenter` 且 `pointerType === "mouse"` 时显示，`pointerleave` 时隐藏；`focus` 时仅在子元素匹配 `:focus-visible` 时显示，`blur` 时隐藏
- [x] 2.4 显示期间监听 `Escape`、捕获阶段的 `scroll` 和 `resize`，发生时隐藏；`suppressed` 为真时不显示
- [x] 2.5 打开时通过 `createPortal` 渲染到 `document.body`，先隐藏测量，在 `useLayoutEffect` 中调用 1.1 的函数定位后再显示；提示元素带 `role="tooltip"` 与 `aria-hidden="true"`

## 3. 接入详情页按钮

- [x] 3.1 `components/LikeButton.js` 内部包上提示，文案与 `aria-label` 同源，随 `liked` 在 “Like” / “Unlike” 之间切换（同时覆盖 App 详情页、已下架 App 页与 Pack 详情页）
- [x] 3.2 `components/AppDetailView.js` 分享按钮包上 “Share” 提示，去掉 `title`，`suppressed` 传分享菜单的展开状态
- [x] 3.3 `pages/packs/[id].js` 分享按钮包上 “Share” 提示（`suppressed` 传分享卡片的展开状态），Pack 选项按钮包上 “Pack options” 提示（`suppressed` 传菜单的展开状态）
- [x] 3.4 `components/PackDetailAppCard.js` 的 ⋮ 按钮包上 “Options for {App 名称}” 提示，`suppressed` 传菜单的展开状态

## 4. 接入选择栏、弹窗、轮播与页脚

- [x] 4.1 `components/SelectionBar.js` 清空按钮补 `aria-label="Clear selections"`、去掉 `title`、包上首选上方的提示；展开列表中的移除按钮去掉 `title`，包上首选上方的 “Remove {App 名称}” 提示
- [x] 4.2 `components/AddAppsDialog.js` 清空按钮补 `aria-label="Clear selections"`、去掉 `title`、包上提示
- [x] 4.3 `components/homeCarousel.js` 上一张 / 下一张按钮包上 “Previous slide” / “Next slide” 提示
- [x] 4.4 `components/Footer.js` 回到顶部由 `<span>` 改为 `<button type="button">`，保留 `id="btnTop"`，补 `aria-label="Go to top"`、去掉 `title`，包上首选上方的提示
- [x] 4.5 `styles/footer.module.scss` 重置 `.backToTop` 的按钮默认样式，`outline: none` 改为只在非 `:focus-visible` 时生效
- [x] 4.6 逐处核对包裹层是否影响父级布局或子选择器，必要时调整父级样式

## 5. 验证

- [x] 5.1 运行 `npm test`，确认全部通过
- [ ] 5.2 浏览器桌面宽度下逐个悬停 11 个按钮，确认文案正确、与无障碍名称一致、没有原生提示，且布局与改动前一致
- [x] 5.3 用 Tab 键聚焦轮播翻页、选择栏清空和回到顶部按钮，确认显示提示，按 Escape 后提示隐藏；在回到顶部按钮上按 Enter 能回到顶部且有焦点框
- [ ] 5.4 确认轮播内、选择栏展开列表内与添加 App 弹窗内的提示不被裁切，回到顶部与选择栏按钮的提示显示在上方且不超出视口
- [ ] 5.5 点击 App 卡片 ⋮、Pack 选项和分享按钮，确认菜单展开期间提示隐藏；鼠标点击轮播按钮后移开，提示不残留
- [x] 5.6 以移动端模拟点按分享与轮播按钮，确认不出现提示
- [ ] 5.7 在详情页点赞与取消点赞，确认悬停时提示在 “Like” / “Unlike” 之间切换
