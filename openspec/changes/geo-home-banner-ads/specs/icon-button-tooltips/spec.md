## REMOVED Requirements

### Requirement: 图标按钮在悬停或键盘聚焦时显示提示
**Reason**: 首页不再有轮播的上一张、下一张按钮，表格中的「首页轮播」一行和对应场景不再适用。
**Migration**: 由「图标按钮悬停或键盘聚焦时显示同名提示」取代，其余按钮、文案和样式要求不变。

### Requirement: 提示完整显示在视口内
**Reason**: 原场景以首页轮播的翻页按钮为例，该按钮已不存在。
**Migration**: 由「提示不被容器裁切且完整显示在视口内」取代，规则不变，改用 App 卡片内的按钮作为示例。

## ADDED Requirements

### Requirement: 图标按钮悬停或键盘聚焦时显示同名提示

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

提示的尺寸、圆角、边框、背景、阴影与字号 MUST 与顶栏图标按钮的提示一致。提示 MUST NOT 拦截鼠标事件，读屏软件 MUST NOT 把提示文案在按钮名称之外再读一遍。鼠标离开按钮或按钮失去焦点时，提示 MUST 隐藏。

#### Scenario: 悬停 App 详情页的分享按钮

- **WHEN** 用户在 App 详情页把鼠标移到分享按钮上
- **THEN** 按钮旁显示提示 “Share”，鼠标移开后提示消失

#### Scenario: 用键盘聚焦回到顶部按钮

- **WHEN** 用户用 Tab 键把焦点移到页脚的回到顶部按钮
- **THEN** 按钮旁显示提示 “Go to top”，焦点移走后提示消失

#### Scenario: 选择栏移除按钮带 App 名称

- **WHEN** 用户展开底部选择栏，把鼠标移到 Visual Studio Code 的移除按钮上
- **THEN** 提示为 “Remove Visual Studio Code”，与该按钮的无障碍名称相同

### Requirement: 提示不被容器裁切且完整显示在视口内

提示 MUST NOT 被按钮所在的任何容器裁切，并 MUST 完整显示在视口内，与视口左右边缘至少保留 8px。提示默认显示在按钮下方；下方空间不足时 MUST 显示在按钮上方。贴着视口底部的按钮（底部选择栏内的按钮、回到顶部按钮）的提示 MUST 显示在按钮上方。

#### Scenario: App 卡片内的提示不被裁切

- **WHEN** 用户在 `/generate` 把鼠标移到某张 App 卡片的 App 选项按钮上
- **THEN** 提示完整可见，不会被 App 卡片截断

#### Scenario: 回到顶部按钮的提示在上方

- **WHEN** 用户把鼠标移到页面右下角的回到顶部按钮上
- **THEN** 提示显示在按钮上方，且右边缘与视口右边缘至少相距 8px

## MODIFIED Requirements

### Requirement: 触屏点按与鼠标点击不留下提示

只有鼠标指针悬停时才 MUST 显示提示；触屏或手写笔点按按钮时 MUST NOT 显示提示。按钮因鼠标点击或触屏点按获得焦点时 MUST NOT 显示提示，只有键盘操作带来的焦点才显示。

#### Scenario: 手机上点按分享按钮

- **WHEN** 用户在触屏手机上点按 Pack 详情页的分享按钮
- **THEN** 分享卡片照常打开，且不出现 “Share” 提示

#### Scenario: 鼠标点击后移开

- **WHEN** 已登录用户用鼠标点击 App 详情页的点赞按钮，然后把鼠标移开
- **THEN** 提示随鼠标移开消失，不会因为按钮仍有焦点而继续显示
