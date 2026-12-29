# Design

## Context

参见 `proposal.md` 的背景说明。当前项目基于 Next.js 16（Pages Router）+ React 19 + SCSS Modules 构建，所有弹层、抽屉、下拉菜单、Tooltip 与部分表单控件均采用第三方库（`react-modal`）或自定义 DOM/事件封装实现，尚未启用原生 `<dialog>`、Popover API、CSS Anchor Positioning 等现代 Web 能力。

同时，部分既有能力（如 `icon-button-tooltips`、`nav-icon-tooltips`、`pack-add-apps`、`install-export`）已在 `openspec/specs/` 中定义了明确的交互、键盘可访问性与视口边界要求；此外，Node.js 运行时为 22，支持 ES2023+ 原生方法（如 `Array.prototype.toSorted()`）。

## Goals / Non-Goals

**Goals:**
- 以可分批验证、低风险的方式将现有 UI 原语与历史 CSS/JS 模式迁移至 `modern-web-guidance` 推荐的原生 HTML/CSS/JS 实现。
- 保持所有既有 `openspec/specs/` 的交互契约、键盘导航与无障碍语义完全一致。
- 针对非 Baseline Widely Available 的特性（如 CSS Anchor Positioning、`popover="hint"`、`appearance: base-select`）提供轻量渐进增强回退，不引入新的外部 polyfill 依赖。
- 迁移完成后安全移除 `react-modal` 依赖。

**Non-Goals:**
- 不修改任何公开 URL 路由（`/apps`、`/apps/:id`、`/packs`、`/packs/:id` 等）。
- 不改变业务逻辑、API 协议或既有视觉设计规范。
- 本次不重写 `HomeCarousel` 广告布局结构（其当前为单条定向展示位而非传统多页轮播）或整体重构 `.dark` 主题体系（仅在后续按需迭代）。

## Decisions

### 1. 弹窗与抽屉统一采用原生 `<dialog>` + `showModal()`
- **选择**：将 `LoginPanel`、`CreatePackModal`、`DeleteAccountModal`、`PackAppsList`、`SearchDialog`、`AddAppsDialog` 以及抽屉组件 `InstallDrawer`、`AppSettingsDrawer` 迁移至受控/Ref 驱动的原生 `<dialog>`。
- **理由**：原生 `showModal()` 自动进入 Top Layer，内置焦点陷阱（focus trap）、`Escape` 键关闭、背景惰性化与 `::backdrop` 样式能力，可直接消除 `react-modal` 依赖及手动 `document.body.style.overflow = "hidden"`、`setTimeout` 聚焦等脆弱逻辑。
- **兼容性与回退**：`<dialog>` 与 `showModal()` 属于 Baseline Widely Available；`closedby="any"` 尚未全浏览器普及，因此对点击遮罩关闭（light-dismiss）保留轻量的 `onClick` 目标判断（`event.target === dialogRef.current`）作为通用回退；进出场过渡优先使用 `@starting-style` + `transition-behavior: allow-discrete`，不支持的浏览器自然降级为无动画即时开关。
- **备选方案**：保留 `react-modal` 仅清理部分代码——无法消除包体积和焦点/样式冲突，故否决。

### 2. 下拉菜单与 Toast 迁移至原生 `popover` API
- **选择**：`PackSelectDropdown`、`UserMenu` 使用 `popover="auto"`；`Toast` 使用 `popover="manual"`。
- **理由**：`popover="auto"` 原生提供 Top Layer 渲染、light-dismiss 与 `Escape` 关闭，无需手写 `document.addEventListener("mousedown" / "keydown")`；`popover="manual"` 让 `Toast` 脱离父容器 `z-index`/`overflow` 限制且不会因点击页面其他位置意外关闭。
- **SSR 与 React 19 注意事项**：在 React JSX 中使用 `popover` 属性与 `toggle` 事件时，仅在客户端事件/Effect 中调用 `showPopover()` / `hidePopover()`，避免 SSR 阶段访问 `HTMLElement`。

### 3. `IconTooltip` 采用渐进增强的 `popover="hint"` + CSS Anchor Positioning
- **选择**：保留 `icon-button-tooltips` 既定的鼠标悬停/键盘 `:focus-visible` 触发规则（排除触屏/点击触发），将定位与显示层优先采用 `popover="hint"` 与 CSS Anchor Positioning（`anchor-name` / `position-anchor` / `position-try-fallbacks`），在 `@supports not (anchor-name: --a)` 时保留现有 `computeTooltipPosition` 作为轻量回退。
- **理由**：`icon-button-tooltips` 规范严格要求“不能被容器裁切、自动上下翻转、距离视口边缘至少 8px、不触发触屏滞留”，而 CSS Anchor Positioning 与 `popover="hint"` 在部分浏览器仍属新特性，采用 `@supports` + 现有计算函数回退可同时满足现代浏览器零 JS 定位与旧浏览器的规范合规性。
- **实施修订**：实际采用 `popover="manual"` 而非 `popover="hint"`。实测 Chrome 156 中，点击提示所属按钮会 light-dismiss 掉 `hint` 提示（即使通过 `showPopover({ source })` 指定来源），与“点赞后提示随之变化”场景冲突；显示与隐藏本就由组件按鼠标/键盘规则控制，`manual` 可满足全部场景。`Escape` 由组件处理并 `preventDefault()`，避免连带关闭外层 `<dialog>`。

### 4. 自定义选择器与复选框的渐进增强
- **选择**：
  - `versionSelect` 与 `categoryFilterSelect`：评估改用原生 `<select>` + `appearance: base-select`，并在 `@supports not (appearance: base-select)` 下回退为标准原生 `<select>` 或保留轻量触发器样式，确保表单语义与键盘方向键导航原生可用。
  - `CheckboxConfig`：以原生 `<input type="checkbox">` 配合 `accent-color` 或纯 CSS `appearance: none` + 伪元素绘制选中态，移除基于状态切换多张 `<img>` SVG 文件的逻辑。

### 5. `legacy-scan` 历史模式直接按指南原地替换
- **选择**：
  - `styles/base.scss` 使用原生 `text-decoration` 简写 + `text-decoration-thickness` + `text-underline-offset`。
  - `styles/searchDialog.module.scss` 使用标准 `scrollbar-color` 与 `scrollbar-width`，并将 `::-webkit-scrollbar` 包裹在 `@supports not (scrollbar-color: auto)` 中。
  - `AppDetailView.js`、`trendingApps.js`、`trendingPacks.js` 直接使用 `toSorted()`（Node 22 与现代浏览器均原生支持）。

## Risks / Trade-offs

- **[Risk] 移除 `react-modal` 后，既有样式选择器（如 `.ReactModal__Overlay`）可能失效** → 迁移每个弹窗时同步将样式迁移至 `<dialog>` 与 `::backdrop`，并在移除依赖前全局检索 `ReactModal` 残留引用。
- **[Risk] `IconTooltip` 在 React 19 下使用 `popover="hint"` 与现有测试或无障碍规范冲突** → 严格对照 `icon-button-tooltips` 与 `nav-icon-tooltips` 的自动化/手工测试用例，确保触屏、`Escape`、滚动隐藏与 `aria-label` 不重读。
- **[Risk] 一次性改动过多交互组件导致回归面过大** → 在 `tasks.md` 中按“低风险基线修复 → 弹窗迁移与去依赖 → 浮层/菜单 → 表单控件”分批推进，每批独立验证构建与测试。
