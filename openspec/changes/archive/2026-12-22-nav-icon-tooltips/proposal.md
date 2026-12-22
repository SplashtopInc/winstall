## Why

顶栏右侧的主题按钮和收藏按钮只有图标，用户悬停时看不出它们是做什么的；头像按钮已经有悬停提示，这两个按钮却没有，体验不一致。窄屏下拉菜单里，主题和登录都有文字，收藏只有一颗心形图标，也不容易看懂。另外 “Favorites” 读起来像全站的热门收藏，改成 “My favorites” 更能说明这是用户自己的收藏架。

## What Changes

- 主题按钮和收藏按钮在悬停或获得键盘焦点时显示提示，样式与头像提示一致（同一个 `navTooltip` 样式）。
  - 主题按钮提示随当前主题变化：浅色时为 “Switch to dark mode”，深色时为 “Switch to light mode”。
  - 收藏按钮提示为 “My favorites”。
- 顶栏左侧的 Splashtop 胶囊去掉浏览器原生 `title` 提示，改用同一套提示样式，文案仍为 “Visit splashtop.com”，左对齐显示。
- 修复 Splashtop 胶囊悬停时底边消失的问题。
- 窄屏（≤ 900px）下拉菜单中不显示这些悬停提示（菜单里已有文字）；收藏项改为显示心形图标加文字 “My favorites”。
- 收藏架相关的名称统一改为 “My favorites”：导航收藏控件的可访问名称、`/my/favorites` 页面主标题、文档标题、标签列表的无障碍名称。副标题、空态、登录说明等其余文案不变。
- 桌面宽度下收藏控件仍只显示心形图标，不显示可见文字。

## Capabilities

### New Capabilities

- `nav-icon-tooltips`: 顶栏图标按钮（主题、收藏）与 Splashtop 胶囊的悬停 / 焦点提示，以及窄屏下拉菜单中的文字标签。

### Modified Capabilities

- `my-likes`: 收藏控件与收藏页的名称从 “Favorites” 改为 “My favorites”；窄屏下拉菜单中收藏控件允许显示文字。

## Impact

- 组件：`components/Nav.js`（提示结构、收藏控件文案与下拉菜单标签）。
- 页面：`pages/my/favorites.js`（主标题、文档标题、标签列表无障碍名称）。
- 样式：`styles/nav.module.scss`（`avatarTooltip` 改为通用的 `navTooltip`，新增 `tooltipAnchor` 与左对齐的 `navTooltipStart`，窄屏隐藏提示，胶囊悬停边框）。
- 公开 URL 不变。
