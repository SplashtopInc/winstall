## Context

动机见 `openspec/changes/archive/2026-12-24-noindex-apps-query-pages/proposal.md`，行为契约见同目录 `spec.md`。

现状约束：

- `/apps` 由 `pages/apps.js` 的 `getStaticProps` 以 SSG + ISR 输出，服务端预渲染时没有 `q`。带 `q` 的请求拿到的是同一份静态 HTML，列表在水合后才由客户端根据 `router.query.q` 加载（见 `apps-list-pagination` 中"直达搜索 URL 水合无错误"）。因此**无法在服务端渲染阶段按 `q` 输出 robots meta**。
- 仓库已有 Next 16 的 `proxy.js`（原 middleware），目前只匹配 `/category`，用于把旧查询参数 308 到新路径。proxy 在命中页面缓存之前运行，可以给静态页响应附加响应头。
- `utils/parsePublisherQuery.js` 的 `parseAppsListQuery(q)` 已是列表页选择数据源（`publisher` / `tag` / `search` / `list`）的唯一判定入口，正则为 `^publisher:\s*(.+)$/i` 与 `^tags:\s*(.+)$/i`，名称 trim 后为空时退化为 `search`。
- `components/MetaTags.js` 已支持 `noindex` 布尔，输出 `<meta name="robots" content="noindex">`。
- 生产环境前面有 nginx 反向代理。

## Goals / Non-Goals

**Goals:**

- 带 `q` 的 `/apps` 首个 HTML 响应即带 `X-Robots-Tag: noindex, follow`，Googlebot 不依赖 JS 渲染也能读到。
- "是不是查询页"的判定只有一处，与列表页区分"全量目录 / 查询"的规则保持一致。
- 不引入水合不匹配。

**Non-Goals:**

- 不把 `/apps` 改成 SSR，也不在服务端取查询数据。
- 不调整 canonical、sitemap 或站内链接（标签 / 发行商链接仍正常指向这些页面）。

## Decisions

### 1. 以 proxy 响应头为主，客户端 meta 为辅

范围取"任何非空 `q`"而不是只限标签 / 发行商筛选：关键词搜索同样是站内搜索结果、同样依赖被屏蔽的 API、canonical 同样指向 `/apps`，且 `q` 可被外部任意构造；统一处理规则更简单，也不用维护前缀白名单。

- **主**：`proxy.js` 的 matcher 增加 `/apps`（精确匹配，不含 `/apps/:id`）。命中时读取 `request.nextUrl.searchParams.get("q")`，交给判定函数；判定为查询页时 `NextResponse.next()` 并设置 `X-Robots-Tag: noindex, follow`，否则直接 `NextResponse.next()`。`/category` 现有重定向逻辑保持不变，按 pathname 分支。
- **辅**：`pages/apps.js` 在 `router.isReady` 之后，按 **URL 中的** `router.query.q`（不是输入框的 `searchInput`）判定，向 `MetaTags` 传入 robots 指令。API 出错时页面直接渲染 `Error`、不经过 `MetaTags`；Googlebot 取不到 API 时走的正是这个分支，所以错误分支单独用 `next/head` 只输出同 `key` 的 robots meta，不附带标题、canonical 等其他标签，保持错误页其余表现不变。

备选方案：

- 只用客户端 meta。Google 能执行 JS 并识别动态插入的 `noindex`，但依赖渲染队列，且其他爬虫多半不执行 JS。不可靠，所以只作兜底。
- 在 `next.config.js` 的 `headers()` 用 `has: [{ type: "query", key: "q" }]` 配置。可行，但无法表达"`q` 仅含空白时不算查询"这一边界，与 `parseAppsListQuery` 的判定会出现分歧。舍弃。
- 把 `/apps` 改为 `getServerSideProps` 以输出 meta。改变渲染模式、放大服务端负载，且与"直达搜索 URL 水合"既有约定冲突。舍弃。

### 2. 判定函数放在 `utils/parsePublisherQuery.js`

新增纯函数 `isAppsQueryPage(q)`：返回 `parseAppsListQuery(q).kind !== "list"`，即 `q` 去除首尾空白后非空。proxy 与页面共用。该文件无 Node / 浏览器专属依赖，可在 proxy 运行时中导入（proxy 已在导入 `utils/categoryShelfPath.js`）。

### 3. `MetaTags` 新增 `robots` 字符串属性

现有 `noindex` 布尔继续输出 `noindex`，不影响已下架 App 等既有页面。新增可选 `robots`（如 `"noindex, follow"`），优先级高于 `noindex`；两者都没有时不输出 robots meta。robots meta 使用固定 `key`（如 `key="robots"`），保证 `next/head` 去重，页内路由切换时只会存在一个、并在切回目录页时被移除。

### 4. 水合安全

`/apps` 为静态页时，水合首轮 `router.isReady === false` 且 `router.query` 为空，此时不输出 robots meta，与静态 HTML 一致；`isReady` 后再按 `q` 计算。`next/head` 的内容在客户端以副作用方式更新，不参与 React 水合比对。

## Risks / Trade-offs

- [nginx 或 CDN 剥离 / 覆盖上游 `X-Robots-Tag`] → 上线后用 `curl -I 'https://winstall.app/apps?q=tags:%20browser'` 核对；客户端 meta 兜底。
- [proxy 匹配 `/apps` 后每个目录页请求都多一次 proxy 调用] → 逻辑只有一次 query 解析，开销可忽略；对无 `q` 的请求直接放行。
- [Search Console 中这类 URL 从 Soft 404 转为"被 noindex 标记排除"，数量短期上升] → 属预期，说明已生效；需告知看报表的人。
- [Google 长期对 noindex 页面降低抓取频率，`follow` 的链接发现效果可能减弱] → 详情页的主要发现途径是 sitemap 与站内其他链接，影响可接受。

## Migration Plan

1. 合并部署后，抽查标签、发行商、关键词搜索 URL 与无 `q` 的 `/apps` 的响应头和渲染后 `<head>`。
2. 在 Search Console 对 Soft 404 点击"验证修正"。
3. 回滚：还原 `proxy.js` 的 matcher 与分支、移除页面上的 robots 传参即可，无数据迁移。
