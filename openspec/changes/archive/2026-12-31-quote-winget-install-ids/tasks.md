# Tasks

## 1. 命令拼装纯函数（`utils/wingetCommand.js`）

- [x] 1.1 新增 `buildExportInstallCommand({ id, pinnedVersion, flags })`，输出 `winget install --id "<id>"`，有钉选时接 ` -v "<version>"`，再接 ` -e`，`flags` 非空时接 ` <flags>`（无 flags 时不留尾随空格），参数顺序与现在一致。验证：`test/wingetCommand.test.js` 断言 `AT&T.GlobalNetworkClient` 的命令含 `--id "AT&T.GlobalNetworkClient"`；未钉选时没有 `-v`，钉选时带 `-v "<version>"`，`flags` 为空时无尾随空格
- [x] 1.2 新增 `buildDetailCommand({ id, pinnedVersion, upgrade })`。安装命令为 `winget install -e --id "<id>"`，钉选时接 ` -v "<version>"`；升级命令为 `winget upgrade -e --id "<id>"`，永远不带 `-v`。验证：同一测试文件断言 spec 场景「详情命令给 id 加引号」里的两条命令，并断言升级时即使传入钉选版本也不带 `-v`

## 2. 生成页与 Pack 导出（`components/AppExport/`）

- [x] 2.1 `ExportApps.js` 改用 `buildExportInstallCommand`，Batch 用 ` && ` 连接、PowerShell 用 ` ; ` 连接，规则不变。验证：本地生成页选两个 app，复制 Batch 和 PowerShell，每条命令都是 `--id "<id>"` 写法，其余参数与改动前相同
- [x] 2.2 `GenericExport.js` 的 `CommandLine` 正则改为匹配 `winget install --id "<id>"`。验证：生成页命令框中 id 仍然单独高亮，flags 仍按原样式显示，多个 app 时仍然一行一条

## 3. App 详情（`components/AppDetailView.js`）

- [x] 3.1 `handleCopy` 改用 `buildDetailCommand`；命令框展示改为基于同一份结果或同一引号规则，展示和复制的文本完全一致。验证：本地打开一个 App 详情，分别在 Install（未钉选、钉选）和 Upgrade 下复制，剪贴板内容与命令框文本逐字一致，id 都带双引号

## 4. 集成检查

- [x] 4.1 运行 `npm test`，全部通过
- [x] 4.2 本地打开 `/apps/AT&T.GlobalNetworkClient`（URL 需编码）或任一含 `&` 的 app，以及一个含该 app 的 Pack，确认详情命令和 Pack 安装抽屉的 Batch / PowerShell 中 `&` 都在双引号内

## Workflow follow-up

- winstall-api 的同步入口字符白名单作为单独的变更，在 winstall-api 仓库里创建。
- 通过评审并完成实现后，归档本变更，并把 delta 同步进 `openspec/specs/install-export/spec.md`。
