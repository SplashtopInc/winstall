## 1. 撤销顶栏品牌区

- [x] 1.1 `components/Nav.js` 与 `styles/nav.module.scss` 反向应用 `3336d85` 和 `4671650` 中与品牌区、胶囊提示相关的改动，恢复整图 logo、紫色当前页文字和固定宽度搜索入口
- [x] 1.2 删除 `public/assets/winstallLogoHorizontal.svg`、`public/assets/winstallLogoHorizontalDark.svg`、`public/assets/splashtopLogo.svg`、`public/assets/splashtopLogoDark.svg` 与 `test/headerBrandAssets.test.js`
- [x] 1.3 删除未归档的 `openspec/changes/header-brand-capsule`，保留 `demo/headerLogo.html`

## 2. 规格与验证

- [x] 2.1 从 `nav-icon-tooltips` 规格中移除胶囊提示需求，并更新其 Purpose
- [x] 2.2 运行 `npm test`，并在浏览器中确认顶栏恢复原样、主题与收藏提示仍正常
