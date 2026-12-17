## Purpose

规定全站顶栏品牌区的结构与行为：winstall 首页入口和 Splashtop 外链必须是两个一眼可分的入口，logo 颜色保持官方原样；同时规定主导航“当前页”的视觉样式，避免与品牌色混淆。

## ADDED Requirements

### Requirement: 顶栏品牌区提供两个可区分的入口

全站顶栏左侧的品牌区 MUST 依次包含：横排的 winstall logo（图标 + 字标）、一条竖线分隔、一个带边框的胶囊形 Splashtop 入口。winstall logo MUST 是指向站点首页 `/` 的链接；Splashtop 胶囊 MUST 是另一个独立链接，二者的可点击区域 MUST NOT 重叠。竖线 MUST 只是装饰，MUST NOT 可点击，也 MUST NOT 被辅助技术读出。Splashtop 胶囊内的 Splashtop logo 视觉高度 MUST 小于 winstall 字标的视觉高度，以体现 winstall 为主品牌。

#### Scenario: 点击 winstall logo 回到首页

- **WHEN** 用户在任意页面点击顶栏中的 winstall logo
- **THEN** 系统 MUST 在当前标签页跳转到站点首页 `/`

#### Scenario: 品牌区按顺序呈现三个部分

- **WHEN** 用户在宽度为 1280px 的视口下打开任意页面
- **THEN** 顶栏品牌区 MUST 从左到右依次显示 winstall logo、竖线、带边框的 Splashtop 胶囊，且 Splashtop logo 的高度 MUST 小于 winstall 字标的高度

### Requirement: Splashtop 胶囊在新标签页打开 Splashtop 官网

Splashtop 胶囊 MUST 链接到 `https://www.splashtop.com/`，MUST 在新标签页打开，并 MUST 带 `noopener` 与 `noreferrer`。胶囊内 MUST 显示一个外链图标（↗）。胶囊 MUST 有区别于常态的悬停样式和键盘焦点样式。胶囊的无障碍名称 MUST 同时包含 “Splashtop” 和“会在新标签页打开”的提示（英文表述，如 `Splashtop (opens in a new tab)`）。

#### Scenario: 点击 Splashtop 胶囊

- **WHEN** 用户点击顶栏中的 Splashtop 胶囊
- **THEN** 系统 MUST 在新标签页打开 `https://www.splashtop.com/`，当前标签页 MUST 保持不变

#### Scenario: 辅助技术读取 Splashtop 胶囊

- **WHEN** 读屏软件聚焦到 Splashtop 胶囊
- **THEN** 读出的名称 MUST 表明这是 Splashtop 链接且会在新标签页打开

#### Scenario: 键盘聚焦胶囊

- **WHEN** 用户用 Tab 键把焦点移到 Splashtop 胶囊
- **THEN** 胶囊 MUST 显示可见的焦点样式

### Requirement: 空间不足时隐藏 Splashtop 胶囊

顶栏 MUST 在以下两个宽度区间隐藏竖线和 Splashtop 胶囊，只保留 winstall logo 作为首页入口：视口宽度小于或等于 520px；以及视口宽度在 901px 到 1180px 之间（含两端，此区间主导航仍完整显示）。其余宽度（521px 到 900px，以及大于 1180px）MUST 显示竖线和胶囊。页脚现有的 Splashtop 入口 MUST 不受影响。

#### Scenario: 手机宽度打开页面

- **WHEN** 用户在宽度为 375px 的视口打开任意页面
- **THEN** 顶栏 MUST 只显示 winstall logo，MUST NOT 显示竖线和 Splashtop 胶囊，且页脚仍 MUST 提供指向 Splashtop 的链接

#### Scenario: 平板宽度打开页面

- **WHEN** 用户在宽度为 768px 的视口打开任意页面
- **THEN** 顶栏 MUST 显示 winstall logo、竖线和 Splashtop 胶囊

#### Scenario: 中等桌面宽度打开页面

- **WHEN** 用户在宽度为 1024px 的视口打开任意页面
- **THEN** 顶栏 MUST 显示 winstall logo 和完整主导航，MUST NOT 显示竖线和 Splashtop 胶囊

#### Scenario: 常见笔记本宽度打开页面

- **WHEN** 用户在宽度为 1280px 或 1366px 的视口打开任意页面
- **THEN** 顶栏 MUST 显示 winstall logo、竖线和 Splashtop 胶囊

### Requirement: 顶栏在桌面宽度下不横向溢出

当视口宽度大于 900px 时，顶栏的品牌区、主导航、搜索入口和右侧图标按钮 MUST 全部容纳在顶栏内容区内，页面 MUST NOT 因顶栏出现横向滚动。空间不足时，搜索入口 MUST 先缩小（最窄 200px，提示文字可以截断显示省略号），右侧图标按钮 MUST 保持原尺寸。空间充足时，搜索入口宽度 MUST 为 440px。

#### Scenario: 1280px 宽度无横向滚动

- **WHEN** 用户在宽度为 1280px 的视口打开任意页面
- **THEN** 页面 MUST NOT 出现横向滚动条，右侧三个图标按钮 MUST 保持 40px 宽

#### Scenario: 刚进入桌面布局时无横向滚动

- **WHEN** 用户在宽度为 901px 的视口打开任意页面
- **THEN** 页面 MUST NOT 出现横向滚动条，搜索入口宽度 MUST 不小于 200px

### Requirement: Logo 颜色保持官方原样

顶栏中 winstall logo 与 Splashtop logo 的形状和颜色 MUST 与官方 logo 资源 `winstall_logo.svg`（浅色主题）和 `winstall_logo_dark.svg`（深色主题）中对应部分一致，包括 winstall 的渐变色值与 Splashtop 的品牌蓝及字标颜色。浅色主题 MUST 使用浅色版配色，深色主题 MUST 使用深色版配色。悬停、聚焦等交互状态 MUST NOT 改变 logo 本身的颜色或透明度，交互反馈 MUST 通过 logo 以外的元素（如胶囊底色、边框、外链图标）表达。

#### Scenario: 浅色主题下的 logo 颜色

- **WHEN** 用户在浅色主题下查看顶栏
- **THEN** winstall logo MUST 使用 `#6D1CDD → #FC3AA2` 渐变（图标阴影层沿用官方的 `#E334AC → #6E1BDC → #6F2B36`），Splashtop 图标 MUST 为 `#156EC5`，Splashtop 字标 MUST 为 `#1F1F21`

#### Scenario: 深色主题下的 logo 颜色

- **WHEN** 用户在深色主题下查看顶栏
- **THEN** winstall logo MUST 使用 `#9447FF → #FF67B9` 渐变（图标阴影层沿用官方的 `#FE66CE → #9B2EFF → #963E4D`），Splashtop 图标 MUST 为 `#3397FA`，Splashtop 字标 MUST 为白色

#### Scenario: 悬停时 logo 不变色

- **WHEN** 用户把鼠标悬停在 winstall logo 或 Splashtop 胶囊上
- **THEN** 两个 logo 的颜色和不透明度 MUST 保持不变

### Requirement: 主导航当前页使用中性文字加渐变下划线

顶栏主导航（Discover、Apps、Essentials、Packs）中表示当前页的链接 MUST 使用与其他导航项相同的正文颜色并加粗显示，且 MUST 在其下方显示一条高 3px、使用 winstall logo 渐变色（浅色主题 `#6D1CDD → #FC3AA2`，深色主题 `#9447FF → #FF67B9`，从左到右）的下划线，下划线贴在顶栏底边。当前页链接 MUST NOT 再使用紫色文字表示选中。非当前页的导航项 MUST NOT 显示该下划线。

#### Scenario: 首页的 Discover 被标为当前页

- **WHEN** 用户打开首页 `/`
- **THEN** 导航中的 Discover MUST 以正文颜色加粗显示，并在下方显示渐变下划线，其余导航项 MUST NOT 显示下划线

#### Scenario: 切换到分类浏览

- **WHEN** 用户打开分类浏览页 `/category` 或其子路径（导航中 Apps 的选中条件保持现状不变）
- **THEN** 渐变下划线 MUST 移到 Apps 下方，Discover MUST 恢复为普通样式
