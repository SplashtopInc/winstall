## Why

Google Search Console 报告约 4,944 个 Soft 404。抽样导出的 1,000 条中，`/apps?q=tags: <name>` 占 530 条、`/apps?q=publisher: <name>` 占 289 条，另有少量关键词搜索 `/apps?q=<keyword>`，带 `q` 的 `/apps` 合计约 82%。这类页面的列表由浏览器从 `api.winstall.app` 加载，而该域的 `robots.txt` 为 `Disallow: /`，Googlebot 渲染时取不到数据，只看到空列表或错误页，于是判为 Soft 404。

带 `q` 的 `/apps` 本质是站内搜索 / 筛选结果，canonical 本就指向 `/apps`，不打算单独收录；Google 也建议不要让站内搜索结果页进入索引。同时 `q` 可以是任意字符串，外部能制造无限多的变体 URL，持续消耗抓取配额。

## What Changes

- 当 `/apps` 的 `q` 参数去除首尾空白后非空时（标签筛选、发行商筛选、关键词搜索都算），页面 MUST 声明 `noindex, follow`：
  - 服务端：在 `proxy.js` 中为这类请求加 `X-Robots-Tag: noindex, follow` 响应头（`/apps` 是 SSG 静态页，服务端渲染时拿不到 `q`，响应头是唯一能在首个 HTML 响应里生效的方式）。
  - 客户端：水合后在文档 `<head>` 中补 `<meta name="robots" content="noindex, follow">`，作为响应头被中间层剥离时的兜底；API 出错的错误页也要带。
- 保留 `follow`，让 Google 仍可沿这些页面上的链接发现 `/apps/:id` 详情页。
- 不改变任何 URL，不加重定向，不改 canonical（遵守 `public-urls` 约束）。
- 不在本次范围：无 `q` 或 `q` 为空的 `/apps`（必须保持可索引）、`/packs/:id` 与 `/category/*` 的 Soft 404、不存在的 `/apps/:id` 返回真 404、`api.winstall.app/robots.txt` 调整。

## Capabilities

### New Capabilities
- `apps-list-indexing`: `/apps` 列表页在不同查询范围下对搜索引擎的索引指令（带 `q` 的搜索 / 筛选结果页 `noindex, follow`，全量目录保持可索引）。

### Modified Capabilities
（无）

## Impact

- 代码：`proxy.js`（扩展 matcher 到 `/apps` 并按 `q` 加响应头）、`utils/parsePublisherQuery.js`（新增判定查询页的纯函数）、`pages/apps.js`（水合后按查询输出 robots meta，含错误分支）、`components/MetaTags.js`（支持 `noindex, follow` 取值）。
- 测试：`test/` 下新增 Node 原生测试，覆盖判定函数与 proxy 响应头。
- SEO：预计 Search Console 中带 `q` 的 `/apps` URL 会从 Soft 404 逐步转入"被 noindex 标记排除"，属预期变化；无 `q` 的 `/apps` 收录不受影响。
- 部署：需确认生产 nginx 不剥离上游的 `X-Robots-Tag` 响应头。
- 无 API、依赖或数据变更。
