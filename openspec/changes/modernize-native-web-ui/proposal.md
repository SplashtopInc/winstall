# Proposal

## Why

当前项目的前端交互与样式层仍大量依赖第三方弹窗库（如 `react-modal`）以及手写的 DOM 传送（`createPortal`）、全局点击/键盘监听、滚动锁定和私有 CSS Hack，增加了包体积与维护成本。借助 `modern-web-guidance` 审查结果，我们可以将相关组件与样式逐步迁移至现代浏览器原生 HTML/CSS/JS 能力，在保持现有对外行为和无障碍体验不变的前提下简化实现并移除冗余依赖。

## What Changes

1. **修复 `modern-web-guidance legacy-scan` 命中的 6 处历史模式**
   - `styles/base.scss`：将 `.illu-box a` 的 `border-bottom` 模拟下划线替换为原生 `text-decoration` + `text-decoration-thickness` + `text-underline-offset`。
   - `styles/searchDialog.module.scss`：为滚动条补充标准 `scrollbar-color` 与 `scrollbar-width`，并将 `::-webkit-scrollbar` 置于 `@supports not (scrollbar-color: auto)` 回退块中。
   - `components/AppDetailView.js`、`components/trendingApps.js`、`components/trendingPacks.js`：将 `[...arr].sort(...)` 替换为不可变原生方法 `arr.toSorted(...)`。
2. **用原生 `<dialog>` 替换 `react-modal` 与自定义弹窗**
   - 迁移 `LoginPanel.js`、`CreatePackModal.js`、`DeleteAccountModal.js`、`PackAppsList.js`（移除 `react-modal` 依赖），以及 `SearchDialog.js`、`AddAppsDialog.js`。
   - 利用原生 `showModal()`、`::backdrop`、`closedby="any"` 及 `@starting-style` 替代手写 `body.style.overflow`、焦点管理与 `Escape` 监听。
3. **用 Top Layer（`popover` / `<dialog>`）与 CSS Anchor Positioning 替换自定义浮层**
   - 抽屉：`InstallDrawer.js`、`AppSettingsDrawer.js` 迁移至原生 `<dialog>` / `popover` 抽屉模式。
   - 提示：`iconTooltip.js` 评估迁移至 `popover="hint"` + CSS Anchor Positioning（保留 `icon-button-tooltips` 既定交互与视口边界回退）。
   - 下拉菜单与提示条：`PackSelectDropdown.js`、`UserMenu.js`、`Toast.js` 迁移至原生 `popover="auto"` / `popover="manual"`。
4. **用现代原生表单与选择器替代手写控件**
   - `versionSelect.js`、`categoryFilterSelect.js` 评估迁移至原生 `<select>` + `appearance: base-select`（带渐进增强回退）。
   - `components/AppExport/InputComponents.js` 中的 `CheckboxConfig` 改用原生 `<input type="checkbox">` + CSS `accent-color` / `appearance: none`，减少自定义 SVG 图标状态切换。

## Capabilities

### New Capabilities

<!-- 纯实现层现代化重构，不新增对外行为规范 -->

### Modified Capabilities

<!-- 保持现有 specs 行为不变（含 icon-button-tooltips、nav-icon-tooltips 等），已在 .openspec.yaml 标记 skip_specs: true -->

## Impact

- **受影响代码**：`components/` 下弹窗、抽屉、下拉菜单、Tooltip、Toast 及表单控件，以及 `styles/` 对应模块样式。
- **依赖变更**：完成全部弹窗迁移后，可从 `package.json` 移除 `react-modal`。
- **兼容性与回退**：涉及非 Baseline Widely Available 特性（如 `appearance: base-select`、CSS Anchor Positioning、`popover="hint"`）时，需按 `modern-web-guidance` 指南提供轻量渐进增强回退。
- **公开 URL 与现有 Spec**：严格遵循 `openspec/specs/public-urls/spec.md` 与既有交互规范，不改变页面路径及用户可见行为。
