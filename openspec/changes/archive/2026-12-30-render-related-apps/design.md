## Context

动机见 `proposal.md`，行为契约见 `specs/app-detail-related-apps/spec.md`。

现状（2026-12-30，`reverse-app-icon-priority` 已归档）：

- `pages/apps/[id].js`：`getStaticPaths` 返回空 `paths` 与 `fallback: "blocking"`；`getStaticProps` 调用 `loadAppDetail`，不存在时返回 `notFound: true` 与 `revalidate: 3600`，故障时抛错以保留旧页；成功时返回 `revalidate: 3600`。
- 页面底部依次挂载 `MoreByPublisher`、`RelatedApps`、`AppDetailPacks`，三者都在 `useEffect` 中由浏览器请求数据。墓碑页（`deletedAt` 非空）同样挂载这三个组件。
- `components/RelatedApps.js`：初始 `loading = true`，服务端 HTML 只有标题与 `Loading related apps...`。请求失败后 `error` 不会在 `appId` 变化时清空，因此站内跳转后区块一直不显示。
- `components/AppIcon.js`：全站图标已统一收口到 `AppIcon`，只接收 `id`、`name`、`icon`，由 `utils/appIconSources.js` 按运行时 `WINSTALL_ICON_BASE` 解析（外链或拼接 `/icons/...`），`getIconBase()` 在服务端读 `WINSTALL_ICON_BASE`，在浏览器读 `_document` 写入的 `winstall-icon-base` meta。
- `components/RelatedAppCard.js`：用 `next/link` 输出 `<a href="/apps/:id">`。勾选时若条目缺 `desc`、`latestVersion` 或 `publisher`，会再请求一次 `GET /apps/:id?exclude=versions`（`utils/ensureAppBasics.js`）。
- `utils/fetchWinstallAPI.js`：服务端优先使用 `WINSTALL_API_INTERNAL_BASE`；超时统一由 `WINSTALL_API_TIMEOUT_MS`（默认 15000 ms）控制；调用方传入的 `signal` 会被内部的 `AbortController` 覆盖，无法单独缩短某次请求的超时。
- winstall-api `GET /apps/related/:id`：返回 `{ total, limit, source_id, filter_enabled, data }`，`data` 为应用列表卡片（含 `fullDesc`、`tags`、`categories`、三项计数等十余个字段）。成功响应按路径 id、`limit`、`filter` 在 Redis 缓存 2 小时；任何失败（包括源应用不在 Qdrant 中）都返回 400，且 400 不缓存。应用下架时其 Qdrant 向量会被删除，因此墓碑页的相关应用请求必然失败。全局限流器当前为空操作。
- 首页 `pages/index.js` 已采用相同思路：`getStaticProps` 用 `Promise.all` 并行取热门应用、热门 Pack、AI 推荐等数据，作为 props 渲染进 HTML，单项失败只让对应区块为空。

## Goals / Non-Goals

**Goals:**

- 相关应用的取数、裁剪与解析只有一处实现，服务端与浏览器兜底共用，可以不启动 Next.js 做单元测试。
- 相关应用无论成败，都不改变 `app-detail-availability` 规定的状态码与保留旧页行为。
- 首次访问（阻塞生成）因本次改造增加的等待不超过 1500 ms。

**Non-Goals:**

- 不改 `MoreByPublisher` 与 `AppDetailPacks` 的取数方式。
- 不改 `fetchWinstallAPI` 的返回约定与默认超时，只新增一个可选参数。
- 不改 winstall-api，包括“源应用不在向量库时返回 400”的行为。
- 不改 `RelatedAppCard` 的外观与勾选逻辑。

## Decisions

### 1. 取数与解析放在 `utils/relatedApps.js`

提供：

- `RELATED_APPS_LIMIT = 4` 与 `relatedAppsPath(id)`：返回 `/apps/related/${encodeURIComponent(id)}?limit=4`。服务端与浏览器使用同一路径，从而共用 winstall-api 的 Redis 缓存键。
- `readRelatedApps(response)`：从响应中取出列表（兼容 `data`、`items`、`apps` 与数组本身，与现有组件一致），截取前 4 条，丢弃缺 `_id` 或 `name` 的条目，每条裁剪为决策 5 的 6 个字段。响应形状不认识时返回 `null`。
- `loadRelatedApps(id, fetchApp, options)`：不含点号的 id 直接返回 `null` 且不请求；否则请求并交给 `readRelatedApps`。超时、网络失败、非 200、形状不对一律返回 `null`。函数自身捕获所有异常，永不抛错。

包 id 判断复用 `utils/appDetailResult.js` 中的 `isPackageId`，改为导出。

**为什么不直接写在页面里**：页面的 `getStaticProps` 与组件的浏览器兜底都要用同一套解析与裁剪，放在一处才能保证两条路径产出的数据形状一致，也便于用桩函数测试。

### 2. 与应用详情并行请求

```js
const [app, relatedApps] = await Promise.all([
  loadAppDetail(params.id, fetchWinstallAPI),
  loadRelatedApps(params.id, fetchWinstallAPI, { timeoutMs: 1500 }),
]);
```

`loadRelatedApps` 永不拒绝，所以 `Promise.all` 的结果只受 `loadAppDetail` 影响：它抛错时整体抛错（ISR 保留旧页或返回 500），返回 `null` 时走 `notFound`。相关应用只在详情成功且应用在架时放进 props。

**备选：串行**（先确认应用存在再取相关应用）。不存在的应用不会多发请求，但首次访问的等待变成两次请求之和。`paths: []` 使每次部署后所有页面的首次访问都是阻塞生成，爬虫恰好集中在这时访问，因此选并行。代价是不存在的应用每个地址每小时最多多发一次请求（404 结果本身缓存 3600 秒，见 `app-detail-availability`），墓碑页同理，结果直接丢弃。

### 3. 1500 ms 超时通过 `fetchWinstallAPI` 的可选参数实现

`fetchWinstallAPI` 新增选项 `timeoutMs`：存在且为正数时覆盖默认超时，并在传给 `fetch` 前从选项中删除（与现有 `recordSearch` 的处理方式相同）。超时后请求被真正中止，返回值仍是 `{ response, error, status }`。

**备选：在外层用 `Promise.race` 包一个计时器。** 不改 `fetchWinstallAPI`，但超时后底层请求仍会挂到默认的 15 秒。部署后集中生成时，这些悬挂的连接会累积，因此不选。

**为什么是 1500 ms**：覆盖未命中 Redis 时的 Qdrant 查询（单次实测约 200–600 ms），即使超时，首次访问最多也只多等 1.5 秒。

### 4. 没取到时不缩短 `revalidate`

页面无论是否取到相关应用都返回 `revalidate: 3600`。

**备选：没取到时返回较短的 `revalidate`**，如首页的 `getRevalidateTime` 指数退避。不选的原因：

- winstall-api 对“临时故障”和“源应用不在向量库”都返回 400，无法区分。缩短后，新收录但尚未生成向量的应用会每隔几分钟重新生成一次，每次多打两个接口请求，且注定失败。
- `revalidate` 作用于整页，缩短会让应用详情也被更频繁地请求。
- 没取到时浏览器会补请求，用户看到的结果与现在相同；代价只是爬虫最多晚 1 小时看到这 4 个链接。

首页可以用退避，是因为首页只有一张、失败基本是临时故障；相关应用是每个应用一张页面，且存在永久失败的情况。

### 5. props 语义与字段裁剪

页面向 `RelatedApps` 传 `initialApps`：

| 值 | 含义 | 组件行为 |
|---|---|---|
| 非空数组 | 服务端取到 | 直接渲染，不发浏览器请求 |
| `[]` | 服务端取到但为空 | 不渲染区块，不发浏览器请求 |
| `null` | 服务端没取到 | 渲染标题与加载文案，浏览器补请求（现有行为） |

每条只保留 `_id`、`name`、`publisher`、`icon`、`desc`、`latestVersion`：

- `_id`、`name`、`publisher`、`icon`：卡片显示、链接与图标。
- `desc`、`latestVersion`（连同 `publisher`）：卡片勾选时 `isAppBasicsIncomplete` 检查这三项，缺任一项就会再请求一次应用详情。只留前四个字段会让每次勾选都多一次请求。

缺失的字符串字段统一为 `""`，以满足 Next.js props 不能含 `undefined` 的限制。

### 6. 图标地址统一交给 `AppIcon`

服务端与浏览器兜底都不拼图标 URL，只传原始 `icon`，由 `AppIcon` 在渲染时按运行时 `WINSTALL_ICON_BASE` 解析。服务端渲染与浏览器水合用的是同一个组件、同一个公式，`getIconBase()` 两边又来自同一个环境变量，因此地址必然一致，不会出现水合不一致。（`RelatedApps` 中原有的 `iconUrl`/`iconPng` 拼接已在 `reverse-app-icon-priority` 中移除。）

### 7. 用 `key={app._id}` 处理站内切换

页面中写 `<RelatedApps key={app._id} appId={app._id} initialApps={relatedApps} />`。

站内从应用 A 跳到 B 时，Next.js 请求 B 的页面数据（与 HTML 同一次生成、同一份缓存），然后在原地重新渲染。React 会复用原来的 `RelatedApps` 实例，而 `useState(initialApps)` 只在首次创建时读取初值，B 的数据会被忽略。加上 `key` 后，id 变化即重建组件，所有状态从 B 的数据开始，同时解决现有“失败一次后一直不显示”的问题；A 的浏览器兜底请求即使晚到，也只会写入已丢弃的实例。

**备选：在组件内监听 `initialApps` 变化并手动同步状态。** 需要自己处理状态重置与请求竞态，代码更多、更易遗漏，因此不选。

`key` 不输出到 HTML，不影响服务端渲染结果、URL 与结构化数据。这是项目中首次用 `key` 重建页面级组件，以后同类区块（如 More by）可沿用。

### 8. 墓碑页不挂载 `RelatedApps`

墓碑页的应用向量已被删除，相关应用请求必然返回 400。页面在 `removed` 时不渲染 `RelatedApps`，props 中的 `relatedApps` 为 `null`。服务端并行发出的那次请求仍会发生（发请求时尚不知道应用已下架），结果直接丢弃。

## Risks / Trade-offs

**API 请求量预期**（不做上线前评估，上线后对比验证）：

| 页面类型 | 现在 | 改造后 | 变化 |
|---|---|---|---|
| 热门应用页（一小时内多人访问） | 每个访问者的浏览器各一次 | 服务端每小时最多一次 | 明显下降 |
| 冷门应用页（一小时不到一次访问） | 每次访问浏览器一次 | 每次访问服务端一次 | 持平 |
| 墓碑页 | 每次访问浏览器一次，必然失败 | 服务端每小时最多一次 | 下降 |
| 不存在的应用 | 不发 | 服务端每小时最多一次 | 新增，量很小 |

- [限流器将来重新启用] winstall-api 被注释掉的全局限流为每 IP 30 分钟 300 次。网站服务端所有请求来自同一 IP，启用后会被限流。应用详情请求已存在同样的问题，并非本次引入。→ 重新启用限流前，须先为网站服务端放行。
- [部署后的请求高峰] 页面缓存清空后，爬虫集中访问触发大量阻塞生成，每次生成的接口请求由 1 个变为 2 个。→ winstall-api 的 Redis 缓存通常不随网站部署清空，相关应用请求多半直接命中；未命中时最多等待 1500 ms。
- [永久失败的应用反复查询 Qdrant] 不在向量库的应用每次都返回不缓存的 400。→ 每个这样的页面每小时最多一次。若以后需要区分，应让 winstall-api 对这种情况返回空列表，另开变更。
- [故障期间丢失旧的相关应用] 与应用详情不同，相关应用没取到时不会保留上次的结果：故障期间重新生成的页面不带链接，Qdrant 恢复且下次重新生成后补上。→ 接受。旧链接仍有效，用户侧有浏览器兜底。
- [页面数据变大] 每页多最多 4 条 × 6 个字段，`desc` 为短描述。→ 远低于 Next.js 128 kB 页面数据警告线；`fullDesc` 等长字段已裁掉。

**上线后验证指标**：

- 对比上线前后 `/apps/related` 的访问量（网关或访问日志），确认总体下降。
- winstall-api 日志 `Query relates for ...` 只在未命中 Redis、真正查询 Qdrant 时打印，用于观察 Qdrant 的实际负载。

## Migration Plan

1. 合并并部署网站。无数据迁移，不改 winstall-api。
2. 部署后抽查一个在架应用：`curl` 原始 HTML 应含 `Related apps` 与 `/apps/` 链接；抽查墓碑页不含该区块。
3. 回滚：回退本次提交即可，组件恢复为纯浏览器请求。
