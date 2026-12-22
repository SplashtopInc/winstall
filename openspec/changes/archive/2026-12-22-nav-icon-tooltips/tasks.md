## 1. 样式（`styles/nav.module.scss`）

- [x] 1.1 把 `.avatarTooltip` 改名为通用的 `.navTooltip`，新增 `.tooltipAnchor`，与 `.userMenuAnchor` 共用悬停显示规则
- [x] 1.2 `.tooltipAnchor:focus-within` 时也显示提示
- [x] 1.3 ≤ 900px 下拉菜单中隐藏 `.navTooltip`，`.tooltipAnchor` 占满宽度
- [x] 1.4 新增左对齐的 `.navTooltipStart`；`.brandPartner` 设为定位容器，悬停或 `:focus-visible` 时显示提示
- [x] 1.5 `.brandPartner:hover` 改写完整的 `border` 简写，避免共用重置规则去掉底边

## 2. 导航（`components/Nav.js`）

- [x] 2.1 主题按钮外包 `tooltipAnchor`，提示内放 `.moon` / `.sun` 两段文案，由全局主题样式切换显示
- [x] 2.2 收藏控件（已登录链接与未登录按钮）外包 `tooltipAnchor`，提示文案为 “My favorites”
- [x] 2.3 收藏控件可访问名称改为 “My favorites”，并加仅在下拉菜单显示的文字 “My favorites”
- [x] 2.4 头像提示改用 `navTooltip`
- [x] 2.5 Splashtop 胶囊去掉 `title`，在链接内放 `aria-hidden` 的 `navTooltip navTooltipStart`，文案 “Visit splashtop.com”

## 3. 收藏页（`pages/my/favorites.js`）

- [x] 3.1 页面主标题、`MetaTags` 文档标题、标签列表 `aria-label` 改为 “My favorites”

## 4. 验证

- [x] 4.1 浏览器中确认桌面宽度下两个提示可见、主题切换后提示文案随之变化
- [x] 4.2 窄屏下拉菜单中提示隐藏，收藏项显示 “My favorites”
- [x] 4.3 `/my/favorites` 主标题与文档标题为 “My favorites”
- [x] 4.4 1280px 宽度下悬停 Splashtop 胶囊：底边保留，显示左对齐的 “Visit splashtop.com” 提示
