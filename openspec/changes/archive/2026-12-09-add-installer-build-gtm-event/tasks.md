## 1. 推送函数

- [x] 1.1 在 `utils/gtm.js` 的 `GTM_EVENT` 中登记 `installerBuild: "ws_installer_build"`，在 `GTM_FIELD` 中登记 `installerCached: "installer_cached"`，确保 `clearedFields()` 能清掉该字段
- [x] 1.2 在 `utils/gtm.js` 新增 `trackInstallerBuild({ installerCached, appCount, appId, packId })`：`installerCached` 不是布尔值、`appCount` 小于 1、`appId` 与 `packId` 同时为空或同时非空时静默返回；`appId` 写 `app_id`，`packId` 写 `pack_id`，两者不同时出现；不写 `install_action`、`install_format`、`command_type`、`has_version`
- [x] 1.3 确认 `trackAppInstall` 与 `trackPackInstall` 不写入 `installer_cached`

## 2. 首个响应的判定与交付

- [x] 2.1 在 `utils/downloadInstantInstaller.js` 的 `downloadInstantInstaller` 增加可选回调参数，在判定出首个响应分支后立即同步调用一次，参数形如 `{ cached }`
- [x] 2.2 三条分支分别交出结果：响应为 JSON 且带下载地址时 `cached` 为真；响应为 JSON 且带轮询地址时为假；响应为安装包内容流时为假。判定以下载地址是否存在为准，不读响应体里的 `cached` 字段
- [x] 2.3 首个响应失败而抛错时不调用回调；保持函数现有的返回值与抛错行为不变，并确保回调抛错不会影响安装包下载

## 3. 接入软件详情

- [x] 3.1 在 `components/AppDetailView.js` 的 `handleDownloadInstaller` 中传入回调，收到 `{ cached }` 后调用 `trackInstallerBuild`，`appCount` 为 1，带该软件的 `appId`，不带 `packId`
- [x] 3.2 确认该处既有的 `trackAppStats` 与 `trackAppInstall` 调用时机和字段都不变

## 4. 接入生成页与 Pack

- [x] 4.1 在 `components/AppExport/ExportApps.js` 新增与 `reportGtmInstall` 并列的回调，收到 `{ cached }` 后调用 `trackInstallerBuild`，`appCount` 为本次软件个数，`packId` 取 `gtmPackId || packId`，不带 `appId`
- [x] 4.2 在 `components/AppExport/InstallerExport.js` 接收该回调并透传给 `downloadInstantInstaller`；`components/AppExport/GenericExport.js` 对应的组件不接入这条事件
- [x] 4.3 如果为此调整 `onInstallTracked` 的参数形式，四个调用点一起改，保持 `ws_app_install` 与 `ws_pack_install` 的字段不变

## 5. 测试

- [x] 5.1 新增 `test/gtmInstallerBuild.test.js`，用 Node 原生测试框架覆盖：已同意时三条分支的 `installer_cached` 取值正确、软件与 Pack 的标识互斥、`appCount` 小于 1 或标识非法时不推送、未同意时不推送、不残留上一条事件的字段、推送的记录不含 `install_action` 与 `install_format`
- [x] 5.2 在 `test/downloadInstantInstallerDispatch.test.js` 中补充断言：回调在首个响应之后、轮询开始之前被调用一次；首个响应失败时不调用
- [x] 5.3 运行 `npm test`，确认测试全部通过

## 6. 验证

- [ ] 6.1 在本地同意分析后手工验证：软件详情下载一个未构建过的安装包，`dataLayer` 立即出现 `installer_cached` 为假的 `ws_installer_build`，轮询结束后才出现 `ws_app_install`
- [ ] 6.2 紧接着用同一配置再下载一次，`dataLayer` 出现 `installer_cached` 为真的 `ws_installer_build`
- [ ] 6.3 在生成页为多个软件下载一次，确认 `pack_id` 为 `generate`、`app_count` 正确且没有 `app_id`
- [ ] 6.4 未同意分析时重复上述操作，确认安装包照常下载且不出现 `ws_installer_build`

## 7. 规格同步

- [x] 7.1 归档时更新 `openspec/specs/gtm-event-tracking/spec.md` 的 Purpose，把安装包构建加入事件列表
- [x] 7.2 归档时把本变更的决策合并到 `openspec/specs/gtm-event-tracking/design.md`
- [ ] 7.3 上线后在 GTM 容器中为 `ws_installer_build` 配置触发器与 GA4 事件，并把 `installer_cached` 注册为自定义维度（不在本仓库范围内）
