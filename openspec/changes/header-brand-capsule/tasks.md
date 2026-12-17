## 1. Logo 资源

- [x] 1.1 写一个一次性脚本，从 `public/assets/winstall_logo.svg` 和 `public/assets/winstall_logo_dark.svg` 拆出横排 winstall logo（图标 30 + 间距 7 + 字标 22，垂直居中），生成 `public/assets/winstallLogoHorizontal.svg` 和 `public/assets/winstallLogoHorizontalDark.svg`；路径、渐变坐标、色值原样复制
- [x] 1.2 用同一个脚本拆出 Splashtop 图标 + 字标 + ®（`viewBox="66 35.61 77 13.42"`），生成 `public/assets/splashtopLogo.svg` 和 `public/assets/splashtopLogoDark.svg`
- [x] 1.3 新增 `test/headerBrandAssets.test.js`：断言四个新 SVG 里的每条 `d` 路径都能在对应的官方源文件中找到，并且所有 `fill`、`stop-color` 的取值都属于源文件中的色值集合（浅色对浅色、深色对深色）

## 2. 品牌区结构（`components/Nav.js`）

- [x] 2.1 把原来的 `Link.brand` 改成 `brandGroup` 容器，里面依次放：首页 `Link`（`aria-label="winstall home"`，浅/深两张横排 logo，`alt=""`）、`aria-hidden` 的竖线、Splashtop 外链
- [x] 2.2 Splashtop 外链指向 `https://www.splashtop.com/`，加 `target="_blank"`、`rel="noopener noreferrer"`、`aria-label="Splashtop (opens in a new tab)"`、`title="Visit splashtop.com"`；里面放浅/深两张 Splashtop logo（`alt=""`）和 `FiArrowUpRight` 图标（`aria-hidden`）

## 3. 样式（`styles/nav.module.scss`）

- [x] 3.1 实现品牌区布局：winstall logo 高 30px；竖线 1×24px，左右边距 18/16px；胶囊高 30px，左右内边距 10px，带边框，`border-radius: 999px`；Splashtop logo 高 14px；↗ 图标 12px；品牌区右边距 36px
- [x] 3.2 胶囊的悬停样式（底色、边框加深）和 `:focus-visible` 轮廓；首页链接也加 `:focus-visible` 轮廓；去掉原来 `.brand:hover` 的 `opacity: 0.85`
- [x] 3.3 深色主题：沿用 `:global(.dark)` 切换浅/深两套图片，胶囊的边框和悬停底色用现有 `--nav-*` 变量
- [x] 3.4 ≤ 520px：隐藏竖线和胶囊，winstall logo 缩到 26px 高
- [x] 3.5 当前页样式：`.mainLink.selected` 改为正文色 + `font-weight: 700`，加 3px 渐变下划线并贴住顶栏底边；浅色用 `#6D1CDD → #FC3AA2`，深色用 `#9447FF → #FF67B9`，色值放在 nav 局部变量里，不改全局 `--accent`
- [x] 3.6 （实现中补充）`.profile` 占满剩余宽度并靠右；搜索入口改为 `flex: 0 1 440px; min-width: 200px`，≤ 900px 时重置为 `flex: none`；图标按钮 `flex-shrink: 0`
- [x] 3.7 （实现中补充）901–1180px 隐藏竖线和胶囊

## 4. 验证

- [x] 4.1 运行 `npm test`，确认新测试和已有测试都通过
- [x] 4.2 在 dev server 上分别检查浅色、深色主题下桌面宽度（1280px）的顶栏：三部分顺序、尺寸、间距与 `demo/headerLogo.html` 的方案 C 一致；悬停胶囊时 logo 本身不变色
- [x] 4.7 （实现中补充）在 901、1000、1024、1180、1181、1200、1280、1366、1440、1600px 下确认顶栏不横向溢出，胶囊只在 901–1180px 和 ≤ 520px 隐藏
- [x] 4.3 检查 768px（胶囊可见、导航已隐藏）和 375px（只剩 winstall logo，页脚 Splashtop 链接仍在）两种宽度
- [x] 4.4 点击 winstall logo 回到 `/`；点击胶囊在新标签页打开 Splashtop 官网；用 Tab 键能依次聚焦两个链接并看到焦点轮廓
- [x] 4.5 依次打开 `/`、`/category`、`/express`、`/packs`，确认渐变下划线落在对应导航项下方，且只出现一条
- [x] 4.6 把新旧 logo 并排截图对比，逐项核对色值与官方资源一致
