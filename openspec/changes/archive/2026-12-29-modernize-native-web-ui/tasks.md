# Tasks

## 1. 基线修复（`legacy-scan` 命中项）

- [x] 1.1 将 `styles/base.scss` 中 `.illu-box a` 的 `border-bottom` 下划线替换为原生 `text-decoration`、`text-decoration-thickness` 与 `text-underline-offset`，并通过 `npx -y modern-web-guidance@latest legacy-scan styles/base.scss` 验证零命中且页面链接样式正常。
- [x] 1.2 为 `styles/searchDialog.module.scss` 的 `.body` 滚动条补充标准 `scrollbar-color` 与 `scrollbar-width`，并将 `::-webkit-scrollbar` 规则包裹在 `@supports not (scrollbar-color: auto)` 中，通过 `legacy-scan` 与搜索弹窗滚动视觉验证完成。
- [x] 1.3 将 `components/AppDetailView.js`、`components/trendingApps.js`、`components/trendingPacks.js` 中的 `[...arr].sort(...)` 替换为 `arr.toSorted(...)`，并通过 `npm test` 与 `legacy-scan` 验证排序结果与现有行为一致。

## 2. 弹窗 `<dialog>` 迁移与移除 `react-modal`

- [x] 2.1 将 `components/LoginPanel.js`、`components/CreatePackModal.js`、`components/DeleteAccountModal.js`、`components/PackAppsList.js` 迁移为原生 `<dialog>` + `showModal()`，移除其中的 `react-modal` 引用并验证打开、背景遮罩、焦点陷阱、`Escape` 关闭与点击外部关闭正常。
- [x] 2.2 将 `components/SearchDialog.js` 与 `components/AddAppsDialog.js` 迁移为原生 `<dialog>` + `showModal()`，移除手动 `document.body.style.overflow`、焦点延时与全局 `Escape` 监听，并验证键盘搜索、选择与关闭流程。
- [x] 2.3 全局检索确认不再存在 `react-modal` 引用后，从 `package.json`（及锁文件）移除 `react-modal` 并运行 `npm run build` 与 `npm test` 验证构建与测试通过。

## 3. Top Layer 抽屉、下拉菜单、Tooltip 与 Toast

- [x] 3.1 将 `components/InstallDrawer.js` 与 `components/AppSettingsDrawer.js` 迁移至原生 `<dialog>` / `popover` 抽屉实现，配合 `@starting-style` 过渡动画，验证导出命令与单应用设置抽屉的开关与滚动行为。
- [x] 3.2 将 `components/PackSelectDropdown.js`、`components/UserMenu.js` 迁移至 `popover="auto"`，移除手写 `document.addEventListener("mousedown" / "keydown")` 外部点击与 `Escape` 逻辑，验证菜单展开、light-dismiss 与选项触发。
- [x] 3.3 将 `components/Toast.js` 迁移至 `popover="manual"` 置于 Top Layer，验证在弹窗或抽屉打开时提示条仍能置顶显示且不拦截页面交互。
- [x] 3.4 改造 `components/iconTooltip.js`，优先采用 `popover="hint"` + CSS Anchor Positioning 定位，并在不支持的浏览器中保留 `computeTooltipPosition` 回退，逐项验证完全满足 `openspec/specs/icon-button-tooltips/spec.md` 与 `openspec/specs/nav-icon-tooltips/spec.md` 的全部场景。

## 4. 原生表单与选择器控件

- [x] 4.1 评估并迁移 `components/versionSelect.js` 与 `components/categoryFilterSelect.js` 至原生 `<select>` + `appearance: base-select`（带 `@supports` 渐进增强回退），验证版本切换与分类筛选的键盘导航、表单可访问性及样式一致性。
- [x] 4.2 将 `components/AppExport/InputComponents.js` 中的 `CheckboxConfig` 替换为原生 `<input type="checkbox">` + CSS `accent-color` / `appearance: none`，移除 `getCheckboxIcon` 多 SVG 图标切换，并验证禁用态、选中态与无障碍标签正确。

## 5. 全量验证

- [x] 5.1 运行 `npm test`、`npm run build` 及 `npx -y modern-web-guidance@latest legacy-scan components pages styles --json`，确认所有测试通过、构建成功且无新增历史模式告警。
