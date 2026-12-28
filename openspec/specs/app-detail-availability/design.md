## Context

动机见 `openspec/changes/archive/2026-12-28-fix-app-detail-error-states/proposal.md`，行为契约见同目录 `spec.md`。以下现状描述的是该变更实施之前的情况。

- `pages/apps/[id].js` 用 `getStaticProps` + ISR（3600 秒），`getStaticPaths` 返回空 `paths` 与 `fallback: true`。
- `fetchWinstallAPI` 默认不抛错，返回 `{ response, error, status }`。超时或网络失败时 `status` 为 `undefined`。页面目前只看 `response`，因此无法区分 404 与故障。
- winstall-api 对不存在的应用返回 404（线上实测）。但 `/apps/trending`、`/apps/suggest` 命中 API 的其他接口并返回 200，`/apps/liked` 返回 401。
- 线上 sitemap 的 12032 个应用 id 全部含点号。
- 项目没有 `pages/500.js`，也没有 `pages/_error.js`。

以下结论在 Next.js 16.4.6 上用独立的临时项目与模拟接口验证过（`next build --webpack` + `next start`）：

| 情形 | `fallback: true` | `fallback: "blocking"` |
|---|---|---|
| 已生成，重新生成时抛错 | 200，旧内容 | 200，旧内容（实施后在本项目上验证） |
| 首次访问，接口 404（浏览器） | 200 骨架屏，再切到 404 页 | 404 |
| 首次访问，接口 500（浏览器） | 200 骨架屏，随后页面以缺失的 props 渲染 | 500，显示 `pages/500.js` |
| 站内链接，接口 500 | 未测 | 整页跳转后显示 `pages/500.js` |

## Goals / Non-Goals

**Goals:**

- “不存在”和“故障”的判定只有一处，且可以不启动 Next.js 做单元测试。
- 保留 ISR，不增加正常情况下对 winstall-api 的请求。

**Non-Goals:**

- 不改 `fetchWinstallAPI` 的返回约定，它有很多其他调用方。
- 不改首页与 `/apps` 的失败重试策略（`utils/revalidateCache.js`）。

## Decisions

### 1. 判定放在 `utils/appDetailResult.js`

提供 `loadAppDetail(id, fetchApp)`，返回应用对象或 `null`（不存在），故障时抛错：

1. `id` 不含点号 → `null`，不请求。
2. `status === 404` → `null`。
3. 有响应且含 `_id` → 应用对象。
4. 其他一律抛错，包括 401、429、5xx、超时、未配置 API，以及 200 但不是应用。

请求路径对 `id` 使用 `encodeURIComponent`，避免含 `/`、`?`、`#` 的 id 打到其他接口。错误消息只含 id 与状态码，不含接口地址与响应体。

页面的 `getStaticProps` 去掉 `try/catch`：`null` 对应 `{ notFound: true, revalidate: 3600 }`，应用对象对应现有 `props`，抛错交给 Next.js。3600 与现状一致。

备选：在 `getStaticProps` 里直接写判断。舍弃，页面文件含 JSX，现有 `node --test` 无法导入。

### 2. 故障时抛错，由 ISR 保留旧页面

Next.js 文档约定：重新生成时 `getStaticProps` 抛错，会继续返回上一次成功的页面并在之后重试。16.4.6 的实现把重试间隔限制在 3～30 秒，不会在故障期间对每次访问都请求接口。

备选：自行缓存上一次成功的数据。舍弃，重复实现框架已有的能力。

### 3. `fallback` 改为 `"blocking"`

`fallback: true` 先返回 200 骨架屏，状态码已无法更改；取数失败后，页面会以缺失的 `app` 渲染，在本项目中就是再次显示 `App not found`，正是要修的问题。`"blocking"` 让首次访问也得到真实的 404 或 500。

代价：直接打开从未生成过的应用页时，浏览器要等接口返回，没有骨架屏。爬虫与站内链接在 `fallback: true` 下本来就按 blocking 处理，所以只影响直接打开的首位访客。页面中的 `router.isFallback` 分支与 `AppSkeleton` 随之删除。

备选：保留 `fallback: true`，在页面内识别取数失败。舍弃，仍返回 200，且依赖框架未承诺的行为。

### 4. `App not found` 内容移到 `pages/404.js`

`notFound: true` 固定渲染 `pages/404.js`。该页是静态页，预渲染时不知道地址，因此挂载后读取 `router.asPath`：路径为 `/apps/<id>` 时渲染现有 `AppNotFound`、`Footer` 与标题 `App not found | winstall`，否则保持通用内容。实测直接打开和站内跳转时 `asPath` 都是真实地址；`router.pathname` 与 `router.query` 在两种情况下不同，不能使用。

路径解析为纯函数 `appIdFromPath(asPath)`，去掉查询参数与 hash 并解码；解码失败时返回空，按通用 404 处理。

挂载前输出通用 404，与预渲染 HTML 一致，不会产生水合错误。因此原始 HTML 的标题是 `Not found | winstall`，浏览器加载后变为 `App not found | winstall`。404 页不会被收录，可以接受。

备选：改用 `getServerSideProps` 自行设置状态码，保留原页面。舍弃，会失去 ISR 与故障时的旧页面。

### 5. 新增 `pages/500.js`

复用 `components/Error.js`（自带重试与返回首页），并用 `getDocumentShellStaticProps`，使 Docker 构建时缺少的 `WINSTALL_API_BASE` 能在运行时补上，与 `pages/404.js` 一致。已验证 500 页支持 `revalidate`。该页对全站未处理的服务端错误生效。

## Risks / Trade-offs

- [长时间故障时，未生成过的应用页每次访问都请求接口，最长等 15 秒] → 不缓存失败是有意的，否则恢复后仍会显示错误；Next.js 会合并同一页面的并发请求。
- [长时间故障时，旧页面可能显示过期版本] → 优于显示“不存在”；恢复后自动更新。
- [新上架应用若先被访问过，404 最长缓存 1 小时] → 与现状一致。
- [将来出现不含点号的 id] → winget 清单规范要求包 id 至少两段；如规范变化，只需改一处判定。

## Migration Plan

随正常版本发布。`.next` 重新构建后，旧的“不存在”缓存随之清除。上线后用 `curl -I` 检查一个存在、一个不存在的应用。回滚：还原代码并重新发布，无数据迁移。
