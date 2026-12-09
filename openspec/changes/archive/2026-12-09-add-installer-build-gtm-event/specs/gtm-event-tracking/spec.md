## MODIFIED Requirements

### Requirement: 未取得分析同意时不推送

站点 MUST 只在用户已经同意分析时，向 `dataLayer` 推送本规格中的事件。同意尚未选择、分析被拒绝，或同意之后又被撤回，都视为未同意。未同意时，站点 MUST NOT 推送 `ws_page_loaded`、`ws_search`、`ws_app_install`、`ws_pack_install`、`ws_share`、`ws_ad_click`、`ws_like` 或 `ws_installer_build`。用户事后同意时，站点 MUST NOT 补推同意之前已经发生的动作。推送失败或 `dataLayer` 不可用时，对应动作 MUST 照常完成。

#### Scenario: 未同意时复制命令不推送

- **WHEN** 用户尚未同意分析，并在软件详情成功复制安装命令
- **THEN** 命令仍复制成功，且 `dataLayer` 不出现 `ws_app_install`

#### Scenario: 撤回同意后不再推送

- **WHEN** 用户曾同意分析，随后撤回，再成功复制一个公开 Pack 的链接
- **THEN** `dataLayer` 不出现 `ws_share`

#### Scenario: 未同意时点赞不推送

- **WHEN** 用户尚未同意分析，并成功点赞一个软件
- **THEN** 点赞仍然成功，且 `dataLayer` 不出现 `ws_like`

#### Scenario: 未同意时下载安装包不推送

- **WHEN** 用户尚未同意分析，并在软件详情下载安装包
- **THEN** 安装包仍照常下载，且 `dataLayer` 不出现 `ws_installer_build`

## ADDED Requirements

### Requirement: 安装包构建请求推送 ws_installer_build

已同意的用户触发安装包下载，并且站点收到该次请求的首个成功响应时，站点 MUST 推送一条 `ws_installer_build`。

`installer_cached` MUST 为布尔值：首个响应直接给出安装包下载地址时为真，首个响应给出轮询地址或直接回传安装包内容时为假。`app_count` MUST 为这次包含的软件个数，且至少为 1。来自软件详情时 MUST 带该软件的 `app_id`，且 MUST NOT 带 `pack_id`。来自生成页或某个 Pack 的安装界面时 MUST 带非空的 `pack_id`，且 MUST NOT 带 `app_id`，来自生成页时 `pack_id` MUST 为 `generate`。记录 MUST NOT 包含 `install_action`、`install_format`、`command_type` 或 `has_version`。

推送 MUST 在首个成功响应到达后立即发生，MUST NOT 等待轮询结束，也 MUST NOT 等待下载动作被触发。因此轮询超时、用户中途离开页面、浏览器下载失败，都 MUST NOT 影响这条已经推送的记录。首个响应失败或请求没有送达时，站点 MUST NOT 推送。每次触发只推一条。

`installer_cached` MUST NOT 出现在 `ws_app_install`、`ws_pack_install` 或本规格的其它事件上。

#### Scenario: 命中已有产物秒下

- **WHEN** 已同意的用户在软件详情下载安装包，首个响应直接给出下载地址
- **THEN** `dataLayer` 出现一条 `ws_installer_build`，`installer_cached` 为真，`app_count` 为 1，带有该软件的 `app_id`，且没有 `pack_id`

#### Scenario: 未命中需要构建

- **WHEN** 已同意的用户在生成页为一组 6 个软件下载安装包，首个响应给出轮询地址
- **THEN** `dataLayer` 出现一条 `ws_installer_build`，`installer_cached` 为假，`app_count` 为 6，`pack_id` 为 `generate`，且没有 `app_id`

#### Scenario: 轮询超时不撤回已推送的记录

- **WHEN** 已同意的用户在某个 Pack 的安装界面下载安装包，首个响应给出轮询地址，随后轮询超时
- **THEN** `dataLayer` 中那条 `installer_cached` 为假的 `ws_installer_build` 仍然保留，且 `dataLayer` 不出现 `ws_pack_install`

#### Scenario: 首个响应失败不推送

- **WHEN** 已同意的用户在软件详情下载安装包，首个响应返回错误
- **THEN** `dataLayer` 不出现 `ws_installer_build`

#### Scenario: 安装包事件不污染后续事件

- **WHEN** 已同意的用户先产生一条 `ws_installer_build`，再产生一条 `ws_search`
- **THEN** `ws_search` 那条记录包含 `search_term`，且不包含 `installer_cached`
