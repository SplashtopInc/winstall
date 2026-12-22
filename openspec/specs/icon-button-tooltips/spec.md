# icon-button-tooltips Specification

## Purpose
顶栏以外只有图标的按钮在鼠标悬停或键盘聚焦时显示与顶栏一致的提示，说明按钮的作用，并让回到顶部按钮可以用键盘操作。
## Requirements
### Requirement: 图标按钮在悬停或键盘聚焦时显示提示

下列按钮在鼠标悬停或通过键盘获得焦点时 MUST 显示提示，提示文案 MUST 与按钮的无障碍名称完全相同：

| 位置 | 按钮 | 提示文案 |
|---|---|---|
| App 详情页、已下架 App 页、Pack 详情页 | 点赞 | 未点赞时 “Favorite”，已点赞时 “Unfavorite” |
| App 详情页、Pack 详情页 | 分享 | “Share” |
| Pack 详情页（拥有者可见） | Pack 选项 | “Pack options” |
| Pack 详情页与 `/generate` 的每张 App 卡片 | App 选项 | “Options for {App 名称}” |
| 底部选择栏 | 清空已选 | “Clear selections” |
| 底部选择栏展开后的每个 App | 移除 | “Remove {App 名称}” |
| 添加 App 弹窗 | 清空已选 | “Clear selections” |
| 页脚 | 回到顶部 | “Go to top” |
| 首页轮播 | 上一张 / 下一张 | “Previous slide” / “Next slide” |

提示的尺寸、圆角、边框、背景、阴影与字号 MUST 与顶栏图标按钮的提示一致。提示 MUST NOT 拦截鼠标事件，读屏软件 MUST NOT 把提示文案在按钮名称之外再读一遍。鼠标离开按钮或按钮失去焦点时，提示 MUST 隐藏。

#### Scenario: 悬停 App 详情页的分享按钮

- **WHEN** 用户在 App 详情页把鼠标移到分享按钮上
- **THEN** 按钮旁显示提示 “Share”，鼠标移开后提示消失

#### Scenario: 用键盘聚焦轮播翻页按钮

- **WHEN** 用户在首页用 Tab 键把焦点移到轮播的下一张按钮
- **THEN** 按钮旁显示提示 “Next slide”，焦点移走后提示消失

#### Scenario: 选择栏移除按钮带 App 名称

- **WHEN** 用户展开底部选择栏，把鼠标移到 Visual Studio Code 的移除按钮上
- **THEN** 提示为 “Remove Visual Studio Code”，与该按钮的无障碍名称相同

### Requirement: 点赞按钮的提示随状态变化

点赞按钮的提示 MUST 与当前点赞状态一致：未点赞时为 “Favorite”，已点赞时为 “Unfavorite”。状态改变后，提示文案 MUST 立即变为新状态对应的文案。

#### Scenario: 点赞后提示随之变化

- **WHEN** 已登录用户在 App 详情页悬停未点赞的点赞按钮并点击它
- **THEN** 提示从 “Favorite” 变为 “Unfavorite”

### Requirement: 提示完整显示在视口内

提示 MUST NOT 被按钮所在的任何容器裁切，并 MUST 完整显示在视口内，与视口左右边缘至少保留 8px。提示默认显示在按钮下方；下方空间不足时 MUST 显示在按钮上方。贴着视口底部的按钮（底部选择栏内的按钮、回到顶部按钮）的提示 MUST 显示在按钮上方。

#### Scenario: 轮播内的提示不被裁切

- **WHEN** 用户把鼠标移到首页轮播的上一张按钮上
- **THEN** 提示完整可见，不会被轮播区域截断

#### Scenario: 回到顶部按钮的提示在上方

- **WHEN** 用户把鼠标移到页面右下角的回到顶部按钮上
- **THEN** 提示显示在按钮上方，且右边缘与视口右边缘至少相距 8px

### Requirement: 触屏点按与鼠标点击不留下提示

只有鼠标指针悬停时才 MUST 显示提示；触屏或手写笔点按按钮时 MUST NOT 显示提示。按钮因鼠标点击或触屏点按获得焦点时 MUST NOT 显示提示，只有键盘操作带来的焦点才显示。

#### Scenario: 手机上点按分享按钮

- **WHEN** 用户在触屏手机上点按 Pack 详情页的分享按钮
- **THEN** 分享卡片照常打开，且不出现 “Share” 提示

#### Scenario: 鼠标点击后移开

- **WHEN** 用户用鼠标点击首页轮播的下一张按钮，然后把鼠标移开
- **THEN** 提示随鼠标移开消失，不会因为按钮仍有焦点而继续显示

### Requirement: 菜单展开时或按 Escape 时不显示提示

按钮打开的菜单或卡片（App 选项菜单、Pack 选项菜单、分享菜单或分享卡片）展开期间，该按钮 MUST NOT 显示提示。提示显示时用户按下 Escape，提示 MUST 立即隐藏。页面滚动或窗口尺寸变化时，正在显示的提示 MUST 隐藏。

#### Scenario: 打开 Pack 选项菜单

- **WHEN** Pack 拥有者悬停 Pack 选项按钮并点击它
- **THEN** 菜单展开，“Pack options” 提示隐藏，不会盖住菜单

#### Scenario: 按 Escape 关闭提示

- **WHEN** 键盘用户聚焦到底部选择栏的清空按钮，看到 “Clear selections” 提示后按下 Escape
- **THEN** 提示立即隐藏，焦点仍在清空按钮上

### Requirement: 这些按钮不使用浏览器原生提示

本能力覆盖的按钮 MUST NOT 带 `title` 属性，避免同时出现浏览器原生提示。每个按钮 MUST 有无障碍名称，且与提示文案相同；底部选择栏与添加 App 弹窗的清空按钮的无障碍名称 MUST 为 “Clear selections”。

#### Scenario: 悬停清空按钮只出现一个提示

- **WHEN** 用户把鼠标移到底部选择栏的清空按钮上并停留两秒
- **THEN** 只显示 “Clear selections” 这一个提示，不出现浏览器原生提示

### Requirement: 回到顶部可以用键盘操作

页脚的回到顶部控件 MUST 是可以通过 Tab 键聚焦的按钮，按 Enter 或空格键 MUST 滚动到页面顶部。获得键盘焦点时 MUST 显示可见的焦点样式。控件何时出现与隐藏 MUST 保持不变。

#### Scenario: 用键盘回到顶部

- **WHEN** 用户把页面向下滚动后，用 Tab 键聚焦到回到顶部按钮并按下 Enter
- **THEN** 页面滚动到顶部，聚焦期间按钮有可见的焦点框并显示 “Go to top” 提示

