## Why

Terms of Use（`/terms`）需要暂时下线：站点上不再展示该页面及其入口。原文需要保留在代码里，以后恢复时只需取消注释，不必从 git 历史中找回。

## What Changes

- `pages/terms.js`：把原页面组件和正文 JSX 整体注释保留；文件改为导出一个返回 `null` 的占位组件，`getStaticProps` 返回 `{ notFound: true }`，使 `/terms` 返回 404。
- `components/Footer.js`：用 JSX 注释 `{/* */}` 注释掉 "Terms of Use" 链接（与同文件中已注释的 Privacy Policy 外链写法一致）。
- `pages/sitemap-static.xml.js`：从静态 sitemap 列表中移除 `'terms'`，并在旁边加注释说明原因，避免 sitemap 指向 404 页面。
- `styles/terms.module.scss`：保留不动（页面恢复时继续使用）。

## Capabilities

### New Capabilities
<!-- 无 -->

### Modified Capabilities
<!-- 无：openspec/specs 中没有任何关于 Terms of Use 页面的需求；本次只是下线该页面，不新增或修改需求，change 设置 skip_specs: true -->

## Impact

- 受影响文件：`pages/terms.js`、`components/Footer.js`、`pages/sitemap-static.xml.js`
- 公开 URL：`/terms` 由 200 变为 404。`/terms` 不在 `public-urls` 规范约束的路径（`/apps/:id`、`/packs/:id`、`/apps`、`/packs`）之内，不违反硬约束。
- SEO：sitemap 不再包含 `/terms`；搜索引擎已收录的 `/terms` 会随 404 逐步移除。
- 依赖与 API：无变化。
