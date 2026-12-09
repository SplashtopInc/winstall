## 1. 注释掉 Terms of Use

- [x] 1.1 `pages/terms.js`：把原有 `import`、`WINGET_PKGS_LICENSE`、`Terms` 组件和 `getStaticProps` 整体放进块注释，顶部用英文写明 "Terms of Use temporarily disabled" 和恢复方法
- [x] 1.2 `pages/terms.js`：新增返回 `null` 的占位 default 组件，以及返回 `{ notFound: true }` 的 `getStaticProps`
- [x] 1.3 `components/Footer.js`：用 `{/* */}` 注释掉整个 Terms of Use `<li>`，并在注释中写 "Terms of Use temporarily disabled"
- [x] 1.4 `pages/sitemap-static.xml.js`：从路径数组中删去 `'terms'`，在该行上方加英文注释 "Terms of Use temporarily disabled"，并说明恢复时需加回

## 2. 验证

- [x] 2.1 执行 `npm run build`，确认构建成功（`pages/terms.js` 仍有合法的 default export）
- [x] 2.2 启动应用，确认 `/terms` 返回 404 状态并显示站点 404 页
- [x] 2.3 确认页脚不再出现 "Terms of Use"，`/sitemap-static.xml` 不再包含 `/terms`
- [x] 2.4 全仓库搜索 `/terms`（排除 `node_modules`、`.next`），确认只剩注释中的引用
- [x] 2.5 执行 `npm test`，确认全部测试通过
