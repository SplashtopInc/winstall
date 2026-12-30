## 1. 取数与解析

- [x] 1.1 修改 `utils/fetchWinstallAPI.js`：新增可选选项 `timeoutMs`，为正数时覆盖默认超时，传给 `fetch` 前从选项中删除，返回约定不变（见 `design.md` 决策 3）；新增 `test/fetchWinstallApiTimeout.test.js`（设置 `WINSTALL_API_BASE`，用响应 `signal` 的桩 `globalThis.fetch`），验证传入 `timeoutMs` 时按该值中止并返回 `error`、`timeoutMs` 不出现在传给 `fetch` 的选项中、未传时仍用默认超时，`npm test` 通过
- [x] 1.2 修改 `utils/appDetailResult.js`：导出 `isPackageId`，确认 `test/appDetailResult.test.js` 仍全部通过
- [x] 1.3 新增 `utils/relatedApps.js`：导出 `RELATED_APPS_LIMIT`、`relatedAppsPath`、`readRelatedApps`、`loadRelatedApps`，规则见 `design.md` 决策 1 与 5
- [x] 1.4 新增 `test/relatedApps.test.js`：覆盖请求路径与 `limit=4`、id 编码、不含点号的 id 不发请求、`data`/`items`/`apps`/数组四种响应形状、多于 4 条截断、缺 `_id` 或 `name` 的条目被丢弃、只保留 6 个字段且缺失字段为 `""`、空结果返回 `[]`、400/超时/网络失败/形状不对返回 `null`、桩函数抛错时不抛出且返回 `null`、传入 `timeoutMs`；`npm test` 通过

## 2. 页面与组件

- [x] 2.1 修改 `pages/apps/[id].js`：`getStaticProps` 用 `Promise.all` 并行调用 `loadAppDetail` 与 `loadRelatedApps`（`timeoutMs: 1500`），详情成功且在架时把结果作为 `relatedApps` 放进 props，否则为 `null`；`revalidate` 一律保持 3600；在架时渲染 `<RelatedApps key={app._id} appId={app._id} initialApps={relatedApps} />`，墓碑页不渲染 `RelatedApps`；按 3.2 与 3.3 核对
- [x] 2.2 修改 `components/RelatedApps.js`：接收 `initialApps`，数组时直接渲染（空数组不渲染）且不发请求，`null` 时沿用浏览器请求并改用 `relatedAppsPath` 与 `readRelatedApps`；保持区块标题、加载文案与样式不变；确认 `npm test` 通过

## 3. 验证

- [x] 3.1 运行 `npm test` 与 `npm run build`，全部通过
- [x] 3.2 用 `next start` 与模拟接口核对：在架应用的原始 HTML（`curl`）含 `Related apps`、最多 4 个 `/apps/` 链接且不含 `Loading related apps...`；相关应用接口返回 400 时页面 200、HTML 含加载文案；相关应用接口挂起时首次访问约 1.5 秒内返回 200；详情 404 时仍为 404；已生成页面过期后详情 500 时仍为 200 旧内容；`/apps/trending` 不请求相关应用接口
- [x] 3.3 在浏览器中核对：服务端已取到时无 `/apps/related` 请求且无水合警告；服务端未取到时浏览器补请求并显示；两次都失败时区块消失；从一个应用点击相关应用进入另一个应用时区块随之更新；A 失败后进入 B 时 B 的区块正常显示；勾选服务端渲染的卡片时不请求 `GET /apps/:id`；墓碑页无该区块且无 `/apps/related` 请求

## Workflow follow-up

- 上线后用 `curl` 抽查线上一个在架应用与一个墓碑页的原始 HTML。
- 上线后对比 `/apps/related` 访问量与 winstall-api `Query relates for ...` 日志数量（见 `design.md` 上线后验证指标）。
- “More by 发行商”区块的服务端渲染另开变更，沿用本次的取数模式与 `key` 写法。
