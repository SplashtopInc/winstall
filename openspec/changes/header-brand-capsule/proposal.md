## Why

顶栏左侧目前只有一个品牌入口：`winstall_logo.svg` 是 “winstall / by splashtop” 上下排版的整图，整块都链接到首页，Splashtop 没有单独的入口。另一种思路是把 winstall 和 Splashtop 两个 logo 横排、中间加一条细竖线、分别链接首页和 Splashtop 官网，但这样两个 logo 大小接近、间距过窄，看上去像同一个 logo，用户容易误点到外站，主次也不清楚。我们希望顶栏既保留 Splashtop 的品牌露出和外链，又让“回首页”和“去 Splashtop”是两个一眼就能分清的入口，同时 logo 本身的颜色不能改。

## What Changes

- 顶栏品牌区改为方案 C（分隔胶囊），对照 `demo/headerLogo.html`：
  - 左侧是横排的 winstall logo（图标 + 字标），点击回首页。
  - 中间是一条竖线分隔，左右留出足够间距。
  - 右侧是缩小后的 Splashtop logo，放在带边框的胶囊按钮里，按钮里有 ↗ 外链图标，点击在新标签页打开 `https://www.splashtop.com/`。
  - 胶囊有悬停底色和键盘焦点样式；无障碍名称写明会在新标签页打开。
- 空间不足时隐藏竖线和 Splashtop 胶囊，只保留 winstall logo：手机窄屏（≤ 520px），以及主导航仍显示但放不下胶囊的中等宽度（901–1180px）。Splashtop 的入口由页脚现有的 “A service by Splashtop Inc.” 承担。
- 顶栏搜索入口改为可伸缩（440px，最窄 200px），保证 900px 以上的桌面宽度不出现横向滚动。
- 两个 logo 的形状和颜色都沿用现有 `winstall_logo.svg` / `winstall_logo_dark.svg` 里的原始路径和色值，浅色、深色主题各用对应的官方配色，不新增、不改动任何颜色。
- 顶栏主导航的“当前页”样式改为：文字用常规正文色并加粗，下方显示一条 3px 的 logo 渐变色下划线；不再使用紫色文字。这样当前页的颜色不会和旁边紫粉色的 winstall logo 混在一起。

## Capabilities

### New Capabilities

- `site-header-brand`: 全站顶栏的品牌区（首页入口、Splashtop 外链胶囊、窄屏下的显示规则、logo 颜色约束）以及主导航“当前页”的样式。

### Modified Capabilities

（无）

## Impact

- 组件：`components/Nav.js`（品牌区结构、外链属性）。
- 样式：`styles/nav.module.scss`（品牌区布局、胶囊、竖线、响应式、当前页下划线、深色主题）。
- 静态资源：在 `public/assets/` 下新增从现有 logo 拆出的横排 winstall logo 和 Splashtop logo（浅色、深色各一份）。现有的 `winstall_logo.svg` / `winstall_logo_dark.svg` 目前只有顶栏在用，改完后代码里不再引用，但文件先保留（外部文档、分享图等可能还在用），删不删另行决定。
- 不涉及 API、数据和依赖变更，也不涉及公开 URL（`/apps`、`/packs` 等路径不变）。
- `demo/headerLogo.html` 是设计参考稿，不参与构建。
