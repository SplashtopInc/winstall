# Proposal

## Why

winget 命令里的包 id 目前没有加引号，版本号已经加了。winget-pkgs 里有 39 个合法 id 含 `&`、`,`、`!`、`@` 或非 ASCII 字母，比如 `AT&T.GlobalNetworkClient`、`IDMComputerSolutions,Inc.UltraEdit`。这些 app 导出的命令现在就是坏的：

- cmd 会在 `&` 处把命令断开，执行两条命令。
- Windows PowerShell 5.1 遇到裸 `&` 直接报语法错误。
- 逗号 id 在 PowerShell 里会被当成数组参数。

安全审查里"id 拼进命令导致注入"这个问题，前提也正是 id 没加引号。

## What Changes

- 所有 winget 命令（生成页和 Pack 的 Batch / PowerShell 导出、App 详情的安装和升级命令）都给包 id 加双引号，写成 `--id "<id>"`。
- 生成页和 Pack 导出的 `--id=<id>` 改为 `--id "<id>"`，与版本号的 `-v "<version>"` 写法一致。
- 详情页展示的命令和复制出去的命令都带引号，两者保持一致。
- 不在前端加 id 或版本白名单，不禁用 Copy，也不跳过任何 app。目录数据的字符校验放在 winstall-api 的同步入口，作为另一份变更单独处理。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `install-export`：
  - 「Per-app install commands」里的命令格式从 `--id=<id>` 改为 `--id "<id>"`。
  - 「App 详情在安装与升级命令之间切换」里的升级命令改为 `winget upgrade -e --id "{id}"`。

## Impact

- 代码：
  - `components/AppExport/ExportApps.js`：导出命令拼装。
  - `components/AppDetailView.js`：详情页命令的展示和复制。
  - `components/AppExport/GenericExport.js`：命令高亮的解析正则。
  - 新增一个纯函数模块，负责拼装命令，方便用 Node 原生测试做黑盒测试。
- 不受影响：
  - Winget Import 的 JSON 和 instant installer 的配置。它们按字段写 id，不经过 shell。
  - 公开 URL。
  - API。
- 用户可见变化：复制和下载的 `.bat` / `.ps1` 文本里，id 两侧多了双引号，winget 解析出的参数值不变。
- 不在本次范围：`SHELL_META` 漏判排版引号、`/api/installer` 的服务端校验。这两项单独处理。
