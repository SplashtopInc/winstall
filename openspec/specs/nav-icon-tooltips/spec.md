# nav-icon-tooltips Specification

## Purpose

顶栏中只有图标的按钮（主题、收藏）以及 Splashtop 胶囊在悬停或获得键盘焦点时显示统一样式的提示，让用户知道它们的作用；窄屏下拉菜单中改为显示文字标签。

## Requirements
### Requirement: 顶栏图标按钮有悬停提示

桌面宽度（> 900px）下，顶栏的主题按钮和收藏按钮在鼠标悬停或其中元素获得键盘焦点时 MUST 显示提示，提示样式 MUST 与头像提示一致。主题按钮的提示 MUST 随当前主题变化：浅色主题为 “Switch to dark mode”，深色主题为 “Switch to light mode”；切换主题后，提示文案 MUST 立即变为新主题对应的文案。收藏按钮的提示 MUST 为 “My favorites”，已登录与未登录时相同。提示 MUST NOT 拦截鼠标事件。

#### Scenario: 浅色主题悬停主题按钮

- **WHEN** 浅色主题下用户把鼠标移到主题按钮上
- **THEN** 按钮下方显示提示 “Switch to dark mode”

#### Scenario: 切换后提示跟随主题

- **WHEN** 用户在悬停状态下点击主题按钮切到深色主题
- **THEN** 提示文案变为 “Switch to light mode”

#### Scenario: 悬停收藏按钮

- **WHEN** 用户把鼠标移到收藏按钮上
- **THEN** 按钮下方显示提示 “My favorites”

### Requirement: Splashtop 胶囊使用同款提示

顶栏的 Splashtop 胶囊在鼠标悬停或获得键盘焦点时 MUST 显示提示 “Visit splashtop.com”，样式 MUST 与顶栏图标按钮的提示一致，并 MUST 与胶囊左边缘对齐。胶囊 MUST NOT 再使用浏览器原生 `title` 提示。该提示 MUST NOT 改变胶囊的无障碍名称。悬停时胶囊 MUST 保持四边完整的边框。

#### Scenario: 悬停 Splashtop 胶囊

- **WHEN** 用户在胶囊可见的宽度下把鼠标移到 Splashtop 胶囊上
- **THEN** 胶囊下方左对齐显示 “Visit splashtop.com”，不出现浏览器原生提示，且胶囊底边仍然可见

### Requirement: 窄屏下拉菜单显示文字而非提示

窄屏（≤ 900px）下拉菜单中，顶栏图标按钮 MUST NOT 显示悬停提示。收藏项 MUST 在心形图标旁显示文字 “My favorites”；主题项继续显示 “Switch theme”。

#### Scenario: 打开窄屏菜单

- **WHEN** 用户在 ≤ 900px 的宽度下打开顶栏下拉菜单
- **THEN** 收藏项显示 “My favorites”，且悬停任一项时不出现提示浮层

