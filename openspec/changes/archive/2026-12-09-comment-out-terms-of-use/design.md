## Context

Terms of Use 由提交 `851b54f` 引入，共涉及 4 个文件：`pages/terms.js`、`styles/terms.module.scss`、`components/Footer.js`（页脚链接）、`pages/sitemap-static.xml.js`（静态 sitemap）。除此之外代码、测试、`public/llms.txt` 与 `openspec/specs` 中都没有引用。下线动机见 proposal.md - Why。

关键约束：项目使用 Next.js 16.4.6 Pages Router，`pages/` 下每个文件都必须 default export 一个 React 组件，否则 `next build` 失败。因此 `pages/terms.js` 不能整个文件注释掉。

## Goals / Non-Goals

**Goals:**
- `/terms` 返回 404，站内不再出现指向它的入口（页脚、sitemap）。
- 原页面代码以注释形式完整保留在原位置，恢复时只需取消注释并删掉占位代码。

**Non-Goals:**
- 不删除 `styles/terms.module.scss`，不调整 `/privacy` 页面中的内容。
- 不为 `/terms` 设置重定向（例如跳到首页或 `/privacy`）。

## Decisions

### 1. `pages/terms.js` 保留文件，正文注释，用 `notFound` 返回 404

做法：
- 把现有的 `import`、`WINGET_PKGS_LICENSE` 常量、`Terms` 组件和 `getStaticProps` 整体放进一个块注释，块注释顶部用英文写明下线原因和恢复方法。
- 文件导出一个返回 `null` 的占位 default 组件，以满足 Pages Router 的要求。
- `getStaticProps` 返回 `{ notFound: true }`。按 Next 文档（`node_modules/next/dist/docs/02-pages/04-api-reference/03-functions/get-static-props.md` 的 `notFound` 一节），这样页面会返回 404 状态并渲染站点的 404 页，即使之前已有生成好的 ISR 页面也会被替换为 404。

备选方案：
- **把文件移出 `pages/`**：路由直接消失，最干净；但这已经不是"注释"，恢复时要移回文件，与需求不符。不采用。
- **整个文件注释掉**：会导致 `next build` 失败。不可行。
- **在 `next.config` 中用 `redirects` / `rewrites` 屏蔽 `/terms`**：下线逻辑会和页面文件分散在两处，恢复时容易漏改。不采用。

### 2. 页脚链接用 JSX 注释

把 `<li><a href="/terms">Terms of Use</a></li>` 整个 `<li>` 放进 `{/* */}` 注释，与同文件中已注释的 Privacy Policy 外链写法一致。只注释 `<a>` 会留下空 `<li>`，可能多出一个空的列表项，所以要注释整个 `<li>`。

### 3. sitemap 移除 `'terms'`

从 `pages/sitemap-static.xml.js` 的路径数组中删去 `'terms'`；数组是单行写法，所以在该行上方加一行英文注释说明 `/terms` 已暂时下线、恢复时需加回。不能把 `'terms'` 留在 sitemap 里，否则会让搜索引擎抓取一个 404 页面。

## Risks / Trade-offs

- [`/terms` 已被搜索引擎收录或外部引用，下线后变成 404] → 这是预期结果；404 会让搜索引擎逐步移除收录。
- [恢复时只取消了一部分注释（例如漏掉页脚或 sitemap）] → 三处注释都写明 "Terms of Use temporarily disabled"，恢复时全局搜索这句话即可找到所有位置。
- [块注释中的原 JSX 不再经过编译和 lint 检查，恢复时可能与当时的组件（如 `MetaTags`、`Footer`）接口不兼容] → 可以接受；恢复时需要按当时的代码重新跑 build 校验。

## Migration Plan

- 部署：正常发布即可，无数据迁移。
- 回滚 / 恢复：取消三处注释，删掉 `pages/terms.js` 中的占位组件和 `notFound` 版 `getStaticProps`，把 `'terms'` 加回 sitemap。
