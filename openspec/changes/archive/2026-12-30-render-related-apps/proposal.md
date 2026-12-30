## Why

应用详情页 `/apps/:id` 的应用正文、`SoftwareApplication` 与 `BreadcrumbList` 已在服务端生成的 HTML 里，但底部的“Related apps”区块要等页面到了浏览器、浏览器自己请求 `GET /apps/related/:id` 之后才有内容。ISR 缓存的 HTML 里这个区块只有标题和 `Loading related apps...`，没有任何应用链接。不执行 JavaScript 的爬虫与 AI 抓取工具看不到这些站内链接，详情页之间也就缺少一条可被抓取的关联路径。

## What Changes

- 服务端生成应用详情页时，与应用详情同时请求 `GET /apps/related/:id?limit=4`，最多等待 1500 ms。取到的相关应用随页面一起缓存，HTML 里直接包含最多 4 张卡片及指向 `/apps/:id` 的真实链接。
- 相关应用请求无论超时、出错还是返回异常内容，都不影响页面结果：404、500、保留旧页这三种行为仍只由应用详情决定（见 `app-detail-availability`）。
- 服务端没取到时，浏览器照旧补请求；成功但为空时不显示区块；两边都取不到（例如 Qdrant 不可用）时整个区块不显示。这是明确的降级设计，本次写入规格。
- 没取到相关应用的页面按正常周期（3600 秒）缓存，不缩短。
- 站内从一个应用跳到另一个应用时，区块随新应用更新。顺带修复现有问题：某个应用的相关应用请求失败一次后，站内跳转到其他应用时区块一直不显示。
- 已下架应用的墓碑页不再显示相关应用区块，浏览器也不再请求。
- 不改变任何公开 URL，不新增结构化数据，不改 winstall-api。

不在本次范围：“More by 发行商”区块的服务端渲染（另开变更）；“Packs with this app”区块（`app-detail-packs` 要求由浏览器请求，保持不变）；为相关应用添加差异说明（不做）；为下架应用推荐替代品。

## Capabilities

### New Capabilities

- `app-detail-related-apps`: 应用详情页“Related apps”区块的数据来源、服务端渲染、失败降级、缓存、站内切换，以及墓碑页与不存在应用的展示规则。

### Modified Capabilities

（无。`app-detail-packs` 中“热门 Pack 区块位于相关应用区块之下”的要求、`app-detail-availability` 的状态码与保留旧页要求、`soft-deleted-apps` 的墓碑页要求均继续成立，不需修改原文。）

## Impact

- 代码：`pages/apps/[id].js`、`components/RelatedApps.js`、`utils/appDetailResult.js`（导出包 id 判断）、`utils/fetchWinstallAPI.js`（新增可选的单次超时参数），新增 `utils/relatedApps.js`。
- 测试：新增 `test/relatedApps.test.js`，新增 `test/fetchWinstallApiTimeout.test.js`。
- 页面数据：每个在架应用页的页面数据多出最多 4 条、每条 6 个字段的相关应用。
- winstall-api：不改接口。`/apps/related/:id` 的请求由“每次页面访问由浏览器发出”变为“每次页面生成由网站服务端发出”，预期总量下降；不存在的应用每个地址每小时最多新增一次请求。详见 `design.md`。
- SEO/GEO：缓存的 HTML 中每个在架应用页多出最多 4 个站内应用链接。
