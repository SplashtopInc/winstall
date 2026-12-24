## Why

顶栏品牌区的“分隔胶囊”方案（winstall 横排 logo + 竖线 + Splashtop 胶囊，提交 `3336d85`）决定不再采用，顶栏恢复到改版前的样子。后续 `nav-icon-tooltips` 给胶囊加的提示也随之失去对象，需要从规格中移除。

## What Changes

- 顶栏品牌区恢复为原来上下排版的 `winstall_logo.svg` / `winstall_logo_dark.svg` 整图，整块链接到首页，去掉竖线和 Splashtop 胶囊（含其提示）。
- 主导航“当前页”恢复为紫色文字（`var(--accent)`），去掉渐变下划线。
- 顶栏搜索入口恢复为固定 `min-width: 440px`，去掉可伸缩和 901–1180px 隐藏胶囊的规则。
- 删除拆分出来的四个 logo SVG 及其测试；未归档的 `header-brand-capsule` change 一并删除。`demo/headerLogo.html` 设计稿保留作参考。
- 主题、收藏按钮的提示和收藏飞入动画不受影响。

## Capabilities

### New Capabilities

（无）

### Modified Capabilities

- `nav-icon-tooltips`: 移除 “Splashtop 胶囊使用同款提示” 这条需求。

## Impact

- `components/Nav.js`、`styles/nav.module.scss`。
- 删除 `public/assets/winstallLogoHorizontal*.svg`、`public/assets/splashtopLogo*.svg`、`test/headerBrandAssets.test.js`。
- 已知副作用：恢复固定宽度搜索入口后，900–1220px 宽度下顶栏会像改版前一样横向溢出。
