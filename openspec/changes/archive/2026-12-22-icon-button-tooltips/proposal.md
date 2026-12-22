## Why

顶栏的图标按钮已经有了统一样式的悬停提示，但页面其余位置还有不少只有图标的按钮：详情页的点赞、分享、⋮ 菜单，底部选择栏的清空与移除，首页轮播的翻页，页脚的回到顶部。它们要么完全没有提示，要么只有出现很慢、键盘聚焦时不显示的浏览器原生 `title` 提示，用户看不出按钮的作用，全站也存在两种提示风格。

## What Changes

- 新增全站通用的图标按钮提示：鼠标悬停或键盘聚焦时显示，样式与顶栏提示一致，文案与按钮的无障碍名称相同。
- 为以下 11 个按钮加上提示：
  - App 详情页、已下架 App 页、Pack 详情页的点赞按钮（随状态显示 “Like” / “Unlike”）
  - App 详情页与 Pack 详情页的分享按钮（“Share”）
  - Pack 详情页拥有者可见的 Pack 选项按钮（“Pack options”）
  - Pack 详情页与 `/generate` 中每张 App 卡片的 ⋮ 按钮（“Options for {App 名称}”）
  - 底部选择栏的清空按钮（“Clear selections”）与展开后每个 App 的移除按钮（“Remove {App 名称}”）
  - 添加 App 弹窗的清空按钮（“Clear selections”）
  - 页脚的回到顶部按钮（“Go to top”）
  - 首页轮播的上一张 / 下一张（“Previous slide” / “Next slide”）
- 上述按钮去掉浏览器原生 `title` 提示；缺少无障碍名称的两个清空按钮补上名称。
- 页脚回到顶部由 `<span>` 改为真正的按钮，可用键盘聚焦与激活。
- 提示只在支持悬停的设备上随鼠标悬停出现；触屏点按不留下提示。按钮打开的菜单展开时不显示提示。
- 不在范围内：关闭（×）与清空搜索按钮、App 卡片上的勾选框、没有被任何页面渲染的旧组件，以及顶栏现有提示的实现。

## Capabilities

### New Capabilities

- `icon-button-tooltips`: 顶栏以外的纯图标按钮在悬停或键盘聚焦时显示统一样式的提示，包括覆盖范围、文案规则、显示与隐藏时机，以及回到顶部按钮的键盘可用性。

### Modified Capabilities

（无）

## Impact

- 新增组件：`components/iconTooltip.js`，样式 `styles/iconTooltip.module.scss`，定位计算放在 `utils/iconTooltipPosition.js` 并配单元测试。
- 修改组件：`components/LikeButton.js`、`components/AppDetailView.js`、`components/PackDetailAppCard.js`、`components/SelectionBar.js`、`components/AddAppsDialog.js`、`components/Footer.js`、`components/homeCarousel.js`，以及 `pages/packs/[id].js`。
- 样式：`styles/footer.module.scss`（回到顶部改为按钮后的样式重置）。
- 不引入新依赖，公开 URL 不变。
