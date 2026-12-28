## 1. 判定逻辑

- [x] 1.1 新增 `utils/appDetailResult.js`：导出 `loadAppDetail(id, fetchApp)` 与 `appIdFromPath(asPath)`，规则见 `design.md` 决策 1 与 4
- [x] 1.2 新增 `test/appDetailResult.test.js`：覆盖应用正常、已下架、404、500、401、超时（无状态码）、200 但不是应用、不含点号的 id 不发请求、id 编码、错误消息不含接口地址与响应体；`appIdFromPath` 覆盖普通 id、含查询参数与 hash、编码字符、非应用路径、解码失败

## 2. 页面

- [x] 2.1 修改 `pages/apps/[id].js`：`getStaticProps` 使用 `loadAppDetail`，不存在时返回 `notFound: true` 与 `revalidate: 3600`，故障时不捕获；`fallback` 改为 `"blocking"`；删除 `isFallback` 分支、`AppSkeleton` 与页内的 `App not found` 分支
- [x] 2.2 修改 `pages/404.js`：挂载后按 `appIdFromPath(router.asPath)` 显示 `AppNotFound`、`Footer` 与标题 `App not found | winstall`，其他路径保持通用内容
- [x] 2.3 新增 `pages/500.js`：复用 `components/Error.js` 与 `getDocumentShellStaticProps`

## 3. 验证

- [x] 3.1 运行 `npm test`，全部通过
- [x] 3.2 用 `next build --webpack`、`next start` 与模拟接口核对状态码：正常 200、不存在 404、`/apps/trending` 404、首次访问遇 500 为 500、已生成页面过期后遇 500 与超时仍为 200 旧内容、恢复后更新（验证时临时缩短 `revalidate`，不提交）
- [x] 3.3 在浏览器中核对：直接打开与站内跳转到不存在的应用、通用 404、500 页的重试，确认无水合错误；已下架应用的墓碑页不变
- [ ] 3.4 上线后用 `curl -I` 核对线上一个存在与一个不存在的应用，确认为 200 与 404

> 2026-12-28 按用户要求归档，用户表示已确认。归档时实测 `winstall.app` 仍在运行旧版本：不存在的应用返回 200，`/apps/trending` 返回 500，因此 3.4 保持未勾选，待新版本发布到生产后复核。
