## 1. 判定函数

- [x] 1.1 在 `utils/parsePublisherQuery.js` 新增并导出 `isAppsQueryPage(q)`：返回 `parseAppsListQuery(q).kind !== "list"`，即 `q` 去除首尾空白后非空即为 `true`
- [x] 1.2 在 `test/parsePublisherQuery.test.js` 补充用例：`tags: reading-ruler`、`publisher: IRCCloud Ltd.`、`chrome`、`name: chrome`、`tags:`、大小写与首尾空白变体返回 `true`；`""`、`"   "`、`undefined`、`null` 返回 `false`

## 2. 服务端响应头

- [x] 2.1 修改 `proxy.js`：matcher 扩展为 `["/category", "/apps"]`，按 `pathname` 分支；`/category` 保留现有 308 逻辑，`/apps` 在 `isAppsQueryPage(searchParams.get("q"))` 为真时返回带 `X-Robots-Tag: noindex, follow` 的 `NextResponse.next()`，否则直接放行
- [x] 2.2 新增 `test/appsRobotsProxy.test.mjs`（Node 原生测试；需注册 resolve hook 把 `next/server` 解析到 `next/server.js`）：构造 `NextRequest` 调用 `proxy()`，断言标签 / 发行商筛选（含 URL 编码 `publisher%3A+IRCCloud+Ltd.`）、关键词搜索、空名称前缀均带该响应头；无 `q`、`?page=2`、仅空白的 `q`、`/apps/:id` 不带；`/category?category=...` 仍为 308

## 3. 客户端 robots meta

- [x] 3.1 修改 `components/MetaTags.js`：新增可选 `robots` 字符串属性，优先于 `noindex`；robots meta 加固定 `key="robots"` 以便 `next/head` 去重；不传时行为不变
- [x] 3.2 修改 `pages/apps.js`：仅在 `router.isReady` 后，按 URL 中的 `router.query.q`（不用输入框状态 `searchInput`）调用 `isAppsQueryPage`，为真时向 `MetaTags` 传 `robots="noindex, follow"`；`path` 仍为 `/apps`
- [x] 3.3 `pages/apps.js` 的 API 出错分支（`error` / `clientError`）仅在查询页时用 `next/head` 输出同 `key` 的 robots meta，不附带标题、canonical 等其他标签，错误页其余表现不变

## 4. 验证

- [x] 4.1 运行 `npm test` 全部通过
- [x] 4.2 本地 `next build && next start` 后用 `curl -I` 检查 `/apps?q=tags:%20browser`、`/apps?q=publisher:%20Mozilla`、`/apps?q=chrome` 带 `X-Robots-Tag: noindex, follow`，`/apps`、`/apps?page=2`、`/apps/Microsoft.PowerToys` 不带
- [x] 4.3 在浏览器打开带 `q` 的 `/apps`，确认水合无报错、`<head>` 中恰有一个 `<meta name="robots" content="noindex, follow">`（含 API 出错的错误页）；页内切换到查询后出现、切回 `/apps` 后消失
- [ ] 4.4 上线后用 `curl -I` 核对生产 nginx 未剥离 `X-Robots-Tag`，并在 Search Console 对 Soft 404 发起"验证修正"

> 2026-12-24 按用户要求归档：生产环境 `curl -I` 已核对，`/apps?q=tags:%20browser`、`/apps?q=publisher:%20Mozilla`、`/apps?q=chrome` 均带 `x-robots-tag: noindex, follow`，`/apps`、`/apps?page=2`、`/apps/Microsoft.PowerToys` 不带，nginx 未剥离。Search Console 的"验证修正"需在仓库外操作，归档时尚未确认，故 4.4 仍未勾选。
