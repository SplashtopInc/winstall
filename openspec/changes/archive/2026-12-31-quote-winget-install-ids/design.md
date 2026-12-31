# Design

## Context

动机见 proposal.md 的 Why 部分。现状如下：

- 生成页和 Pack 安装抽屉的 Batch / PowerShell 命令，在 `ExportApps.js` 里用模板字符串拼出 `winget install --id=${app._id}${versionFlag} -e ${appFilters}`。版本号写成 `-v "${pinnedVersion}"`，已经有引号。
- App 详情的命令在 `AppDetailView.js` 里拼了两遍：
  - `handleCopy` 拼出要复制的字符串。
  - JSX 单独拼一遍命令框里的展示文本。
  两份都是 `--id ${app._id}`，没有引号。
- `GenericExport.js` 的 `CommandLine` 用 `/^(winget install --id=)(\S+)(.*)$/` 拆出 id 来高亮。`splitScriptLines` 按 ` && ` / ` ; ` 把脚本拆成多行展示。
- `--log`、`--location`、`--override` 已经用 `quoteWingetValue` 加了引号，`--scope` 的值来自固定选项。
- Winget Import 的 JSON 和 instant installer 的配置都按字段写 id，不经过 shell。
- 现有测试都只针对 `utils/` 下的纯函数。命令字符串现在写在组件里，没法直接测。

## Goals / Non-Goals

**Goals:**

- 所有 winget 命令里的 id 都是一个带双引号的参数。
- 详情页展示的命令和复制出去的命令来自同一个来源，不会不一致。
- 命令拼装放进纯函数，可以用 Node 原生测试做黑盒测试。

**Non-Goals:**

- 前端不校验或过滤 id 和版本的字符，不禁用 Copy，也不跳过 app。目录数据的字符白名单由 winstall-api 的同步入口负责，见下面的 D3。
- 不改命令里参数的顺序：
  - 导出命令仍然是 `--id … -v … -e flags`。
  - 详情命令仍然是 `-e --id … -v …`。
- 不改 Winget Import、instant installer 配置、`/api/installer`，也不改 `SHELL_META`。

## Decisions

### D1：写成 `--id "<id>"`，不写成 `--id="<id>"`

- 版本号已经是 `-v "<version>"`，id 写成独立带引号的参数，两者形式一致。
- 详情页现在本来就是 `--id <id>` 这种空格分隔的写法，只需要补上引号。
- `--id="x"` 在 cmd 里没问题。但在 Windows PowerShell 5.1 里，"开头不是引号、中间带引号"的原生参数，转发给外部程序时有过参数重组的已知问题。独立带引号的参数在两种 shell 里的行为都很确定。
- 两种写法 winget 解析出的参数值相同。

**放弃的方案：**

- 保留 `--id=` 再给值加引号：效果相同，但需要额外解释 PowerShell 的行为，而且和 `-v` 的写法不一致。

### D2：抽出纯函数模块 `utils/wingetCommand.js`

导出两个函数：

- `buildExportInstallCommand({ id, pinnedVersion, flags })`：返回生成页和 Pack 导出中一个 app 的安装命令。
- `buildDetailCommand({ id, pinnedVersion, upgrade })`：返回详情页的安装命令或升级命令。

使用方：

- `ExportApps.js` 和 `AppDetailView.js` 的 `handleCopy` 都改为调用这两个函数。
- 详情页命令框的展示也改为基于同一个结果，保证展示和复制完全一致。高亮可以在拿到结果后再拆，也可以用同一份 id 和版本按相同的引号规则渲染，具体由实现决定，但必须满足 spec 里"展示 = 复制"的要求。

**放弃的方案：**

- 只在三处模板字符串上直接补引号：改动最少，但展示和复制仍然是两份各自拼的字符串，以后容易再次不一致，也没法测试。

### D3：前端信任目录数据，不加白名单

- 用户只能从目录里选 app。Pack 里不在目录中的 id 会被标为 unavailable，不进入可安装列表。钉选的版本也必须在目录的 `versions[]` 里。
- 所以命令里出现的 id 和版本都来自 winstall-api 的目录数据。按 AGENTS.local.md "只在系统边界校验"的约定，字符白名单放在 winstall-api 的同步入口。
- 加引号之后，`& | < > ; , ( )` 和空格在两种 shell 里都只是普通字符。在双引号里仍然危险的字符（`"`、`%`、`$`、反引号、排版引号）由 winstall-api 的白名单负责挡住。

### D4：高亮正则跟着新格式改

`CommandLine` 的正则改为匹配 `winget install --id "<id>"`，拆出的 id 片段带不带引号由实现决定。

这里的 id 不含空格：winget schema 不允许 id 里有空白字符。所以 `splitScriptLines` 按 ` && ` / ` ; ` 拆分不受影响。

## Risks / Trade-offs

- **[风险] 用户自己保存的旧脚本和新脚本对比时会出现差异。** → 只是多了两个引号，winget 收到的参数值不变，执行结果相同。
- **[风险] 版本号如果含 ` ; ` 或 ` && `，`splitScriptLines` 会把展示行拆错。** 这是现有行为。用当前 winget-pkgs 数据核对过，没有这样的版本号。这里只影响展示，复制和下载用的仍是完整的单行脚本。本次不处理。
- **[取舍] 只有前端加引号、winstall-api 的白名单还没上线时**，双引号里的 `$(…)`、`%VAR%` 仍然会展开。当前目录数据里没有这些字符，所以没有实际暴露面。两份变更各自独立，可以分别上线。

## Migration Plan

纯前端改动，没有数据迁移。

回滚：还原这次提交即可。
