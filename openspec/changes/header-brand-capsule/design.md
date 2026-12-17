## Context

- 顶栏在 `components/Nav.js`，样式在 `styles/nav.module.scss`。品牌区现在是一个 `Link href="/"`，里面放两张 `<img>`：`winstall_logo.svg` 和 `winstall_logo_dark.svg`，靠 `:global(.dark)` 切换显示哪一张。
- 这两张图是 “winstall / by splashtop” 上下排版的整图。图里 winstall 图标高度跨两行，所以没法直接拿来做横排。
- 主题靠 `body` 上的 `.light` / `.dark` 类切换，导航“当前页”现在用 `color: var(--accent)`（`#9b2eff`）。
- 顶栏高 64px；导航在 ≤ 900px 时隐藏，≤ 520px 时左右内边距缩到 16px。
- 搜索入口原来是固定的 `min-width: 440px`，不会缩小。原品牌区约 153px 宽，这套布局在 900–1220px 之间就已经会横向溢出；方案 C 的品牌区约 340px，溢出范围会扩大到 1407px 以下。
- 视觉参考：`demo/headerLogo.html` 的“方案 C”。
- 需求见 `specs/site-header-brand/spec.md`。

## Goals / Non-Goals

**Goals:**

- 按方案 C 实现品牌区，尺寸、间距与 demo 一致。
- 保证 logo 颜色和官方资源逐字节一致，深浅主题都正确。
- 不引入新依赖，不明显增加首屏体积。

**Non-Goals:**

- 不改页脚的 Splashtop 入口。
- 不改手机端下拉菜单里的内容。
- 不删除现有的 `winstall_logo.svg` / `winstall_logo_dark.svg`。
- 不加 Splashtop 外链点击的 GTM 埋点（需要的话另起 change）。

## Decisions

### 1. Logo 用拆分后的静态 SVG 文件，不用内联 React 组件

从 `winstall_logo.svg` / `winstall_logo_dark.svg` 里拆出两组文件放到 `public/assets/`：

- `winstallLogoHorizontal.svg` / `winstallLogoHorizontalDark.svg`：横排 winstall。原图标路径（含阴影层）和原字标路径用 `transform` 重新摆放：图标 30 单位高，间距 7，字标 22 单位高，垂直居中。`viewBox` 紧贴内容。
- `splashtopLogo.svg` / `splashtopLogoDark.svg`：Splashtop 图标 + 字标 + ®，`viewBox` 取原图中这几条路径的外框（`66 35.61 77 13.42`）。

所有 `d` 路径、渐变坐标、`stop-color`、`fill` 都原样复制，只调整 `viewBox` 和外层 `transform`。用脚本拆，不手工改路径。

- **为什么不用内联 SVG + CSS 变量**（demo 的做法）：内联会把约 12KB 的路径塞进每个页面的 HTML 和 JS 包，图片则能被浏览器缓存；而且现有代码已经是“浅色、深色两张 `<img>` 切换”的模式，沿用这个模式改动最小。
- **为什么不在一个 SVG 里用 `prefers-color-scheme`**：站点主题由用户手动切换（`body.dark`），不跟随系统设置，`<img>` 里的 SVG 读不到页面上的类。

文件名用 lowerCamelCase，遵循 AGENTS.md。

### 2. 品牌区结构

```
<div class=brandGroup>
  <Link href="/" class=brand aria-label="winstall home">  ← 两张 img（浅/深），alt=""
  <span class=brandDivider aria-hidden="true">
  <a class=brandPartner href="https://www.splashtop.com/" target="_blank"
     rel="noopener noreferrer" aria-label="Splashtop (opens in a new tab)">
     ← 两张 img（浅/深），alt=""  +  FiArrowUpRight（aria-hidden）
```

- 外链图标用项目已有的 `react-icons/fi`（Nav 里已经在用 `FiSearch`、`FiMoon`），不新增依赖。
- 无障碍名称放在链接的 `aria-label` 上，图片的 `alt` 设为空，避免读屏软件把名字读两遍。

### 3. 尺寸与样式（对照 demo 方案 C）

- winstall 横排 logo 高 30px。竖线 1×24px，用 `var(--nav-border)`，左边距 18px、右边距 16px。
- 胶囊高 30px，左右内边距 10px，`1px solid var(--nav-border)`，`border-radius: 999px`。里面的 Splashtop logo 高 14px，↗ 图标 12px，颜色 `var(--nav-muted)`，和 logo 间距 6px。
- 悬停：胶囊底色变为 `var(--nav-hover-bg)`，边框变为 `var(--nav-border-hover)`。键盘焦点：`:focus-visible` 时显示 2px 轮廓。
- 去掉现在 `.brand:hover { opacity: 0.85 }`，因为它会改变 logo 的视觉颜色，违反“不改 logo 颜色”的要求。winstall 链接保持无悬停效果，只加 `:focus-visible` 轮廓。
- 品牌区右边距从 28px 调到 36px，给导航留出呼吸空间。
- ≤ 520px：`.brandDivider`、`.brandPartner` 设为 `display: none`，winstall logo 缩到 26px 高。

### 3.1 防止顶栏横向溢出

- `.profile`（右侧区域）改为 `flex: 1 1 auto` 并靠右对齐，`min-width: 0`，让它占满剩余宽度、也能被压缩。
- 搜索入口改为 `flex: 0 1 440px; min-width: 200px`：空间够时 440px，不够时最窄缩到 200px，提示文字已有省略号截断。
- `.profile` 的其他子元素（主题、收藏、用户按钮）设 `flex-shrink: 0`，保持 40px。
- 901–1180px 隐藏竖线和胶囊：这个区间主导航还在，加上胶囊放不下。1180 的来源：内边距 100 + 品牌区约 340 + 品牌区右边距 36 + 导航约 380 + 搜索最小 200 + 按钮区约 150 ≈ 1206，实测胶囊在 1181px 时刚好放得下。
- ≤ 900px 时搜索入口在下拉菜单（纵向排列）里，要把 `flex` 重置为 `none`，否则 440px 的 flex-basis 会作用到高度上。
- 实测结果：901–1600px 之间顶栏都不溢出。原来 900–1220px 的溢出也随之消失。
- 备选方案“1180px 以下把搜索入口收成图标、胶囊始终显示”被否掉：901–1011px 之间仍会溢出。

### 4. 当前页下划线

`.mainLink.selected` 改为：文字 `var(--textColor)`、`font-weight: 700`，加一个 `::after` 伪元素：`position: absolute; left: 12px; right: 12px; height: 3px`，用 `bottom` 让它贴住顶栏底边（链接在 64px 顶栏里垂直居中，偏移量按链接高度算；实现时以实际渲染效果为准微调）。背景是 `linear-gradient(90deg, #6D1CDD, #FC3AA2)`，`:global(.dark)` 下换成 `#9447FF, #FF67B9`。

- 渐变色值直接写在 `nav.module.scss` 的局部变量里（`--nav-active-from` / `--nav-active-to`），不改全局的 `--accent`，避免影响站内其他用 `--accent` 的地方。
- 备选方案“紫色底色胶囊”被否掉：仍然是紫色，跟 logo 挨在一起还是会混。

## Risks / Trade-offs

- [拆分的 SVG 和官方 logo 出现偏差] → 用脚本从原文件复制路径和色值；实现后在浏览器里把新旧 logo 放在一起对比；在 tasks 里加一条“色值逐项核对”。
- [胶囊有按钮感，可能被当成功能按钮] → 加 ↗ 图标和悬停提示（“Visit splashtop.com”），明确是外链。
- [窄屏隐藏胶囊，手机端顶栏看不到 Splashtop] → 页脚已有 “A service by Splashtop Inc.” 外链，可以覆盖。这是需求里明确接受的取舍。
- [下划线 `bottom` 偏移依赖导航链接高度，字体还没加载完时可能跳动] → 改用相对顶栏定位：让 `.nav` 撑满 64px 高、链接 `align-self: stretch`，伪元素设 `bottom: 0`，不依赖字体高度。最终用哪种由实现阶段看效果决定，两种都满足 spec。
- [深色主题下 Splashtop 的 ® 是 `#1D252C`，几乎看不见] → 照官方深色资源原样保留，不擅自改色；如需修正，应该由品牌方更新官方资源。

## Migration Plan

纯前端样式和静态资源改动，随常规版本发布。回滚只需还原 `Nav.js`、`nav.module.scss` 和新增的 SVG。

## Open Questions

- 旧的 `winstall_logo.svg` / `winstall_logo_dark.svg` 是否还被站外使用（README、社交分享图等），确认后再决定是否删除。不影响这次实现。
