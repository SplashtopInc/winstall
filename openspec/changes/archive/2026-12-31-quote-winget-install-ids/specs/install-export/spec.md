# Spec Delta

## MODIFIED Requirements

### Requirement: Per-app install commands

Each selected app MUST produce its own `winget install --id "<id>" -e` command, plus that app's effective flags. When that app has no explicit version pin (`appVersion` missing or blank), the command MUST omit `-v`. When the user has explicitly selected a version, the command MUST include `-v` with that version, including when the version equals the catalog tip (`versions[0]` when a version list is present). The Winget Import package `Version` field MUST use the same pin-or-omit rule (omit `Version` when unpinned). An instant installer app whose `command` is `install` MUST use that same pin-or-omit rule for its package version. Batch MUST join those commands with `&&`. PowerShell MUST join them with `;`. The displayed command MAY wrap one install per line; copy and download MUST still use the existing single-line joined script. The export MUST NOT emit a single `winget install` with multiple package ids. Unless the user requests interactive install, each command MUST include `--silent`.

#### Scenario: Batch copies joined per-app commands
- **WHEN** a user copies the Batch export for two apps
- **THEN** the clipboard MUST contain two `winget install --id "` commands joined by ` && `, each with `-e` and that app's effective flags

#### Scenario: Display wraps one install per line
- **WHEN** a user views Batch or PowerShell with more than one app
- **THEN** the command box MUST show one install per line, with the joiner at the end of each line except the last

#### Scenario: Official multi-id syntax is not used
- **WHEN** a user exports more than one app
- **THEN** the system MUST NOT present or copy `winget install <id1> <id2>` as the install command

#### Scenario: Unpinned app omits -v
- **WHEN** a user copies Batch for an app they never explicitly version-selected
- **THEN** that app's command MUST omit `-v`

#### Scenario: Explicit tip pin includes -v
- **WHEN** a user copies Batch for an app whose explicit version equals the catalog tip
- **THEN** that app's command MUST include `-v` with that version

#### Scenario: 含 shell 字符的 id 作为一个带引号的参数
- **WHEN** 用户导出 id 为 `AT&T.GlobalNetworkClient` 的 app，选择 Batch 或 PowerShell
- **THEN** 该 app 的命令 MUST 含 `--id "AT&T.GlobalNetworkClient"`，`&` MUST 只出现在这对双引号之内

### Requirement: App 详情在安装与升级命令之间切换

App 详情的命令区 MUST 用 Install 与 Upgrade 两个 tab 切换同一条命令框和同一个 Copy。默认 tab MUST 为 Install。该选择 MUST 只存在于当前这次页面查看，MUST NOT 写入持久存储。区块标题 MUST 为 `Install or upgrade {name} with winget`，其中 `{name}` 为该应用的显示名称。区块标题 MUST NOT 写成 `{name} with winget`。版本下拉在展示时 MUST 与 Install tab 位于同一行。Install tab MUST 展示安装命令，规则与本能力中详情页安装命令一致。Upgrade tab MUST 展示 `winget upgrade -e --id "{id}"`，MUST NOT 包含 `-v`。两个 tab 的命令 MUST 把包 id 写成一个带双引号的参数，命令框展示的命令 MUST 与 Copy 复制的命令一致。切换 tab MUST 清掉复制成功状态。这些 tab MUST NOT 使用生成页导出 tab 的持久化行为。

#### Scenario: 命令区标题写明安装与升级

- **WHEN** 用户打开已找到应用的详情页，且该应用显示名称为 `WinBox`
- **THEN** 命令区标题 MUST 为 `Install or upgrade WinBox with winget`

#### Scenario: 版本与 Install 同行

- **WHEN** 用户打开有目录版本的 App 详情页，且当前为 Install
- **THEN** 版本下拉 MUST 与 Install tab 位于同一行

#### Scenario: 默认展示安装命令

- **WHEN** 用户打开 App 详情页
- **THEN** 命令区 MUST 显示 Install tab 为选中，并展示该 App 的安装命令与 Copy

#### Scenario: 切换到升级命令

- **WHEN** 用户在 App 详情页选择 Upgrade
- **THEN** 命令框 MUST 改为 `winget upgrade -e --id "{id}"` 且不带 `-v`，版本下拉 MUST 隐藏，Copy MUST 复制这条升级命令

#### Scenario: 换 tab 清掉复制成功

- **WHEN** 用户复制当前命令后看到复制成功，再切换到另一个命令 tab
- **THEN** 复制成功状态 MUST 被清掉

#### Scenario: 不记住上次的 tab

- **WHEN** 用户在某次查看中选择了 Upgrade，然后重新打开该 App 详情
- **THEN** 命令区 MUST 再次默认停在 Install

#### Scenario: 详情命令给 id 加引号

- **WHEN** 用户打开 id 为 `AT&T.GlobalNetworkClient` 的 App 详情页，分别查看并复制 Install 与 Upgrade 命令
- **THEN** 两条命令 MUST 分别为 `winget install -e --id "AT&T.GlobalNetworkClient"` 与 `winget upgrade -e --id "AT&T.GlobalNetworkClient"`，命令框展示的文本 MUST 与复制的文本一致
