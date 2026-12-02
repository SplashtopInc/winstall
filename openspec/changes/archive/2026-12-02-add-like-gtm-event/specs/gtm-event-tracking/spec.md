## MODIFIED Requirements

### Requirement: 未取得分析同意时不推送

站点 MUST 只在用户已经同意分析时，向 `dataLayer` 推送本规格中的事件。同意尚未选择、分析被拒绝，或同意之后又被撤回，都视为未同意。未同意时，站点 MUST NOT 推送 `ws_page_loaded`、`ws_search`、`ws_app_install`、`ws_pack_install`、`ws_share`、`ws_ad_click` 或 `ws_like`。用户事后同意时，站点 MUST NOT 补推同意之前已经发生的动作。推送失败或 `dataLayer` 不可用时，对应动作 MUST 照常完成。

#### Scenario: 未同意时复制命令不推送

- **WHEN** 用户尚未同意分析，并在软件详情成功复制安装命令
- **THEN** 命令仍复制成功，且 `dataLayer` 不出现 `ws_app_install`

#### Scenario: 撤回同意后不再推送

- **WHEN** 用户曾同意分析，随后撤回，再成功复制一个公开 Pack 的链接
- **THEN** `dataLayer` 不出现 `ws_share`

#### Scenario: 未同意时点赞不推送

- **WHEN** 用户尚未同意分析，并成功点赞一个软件
- **THEN** 点赞仍然成功，且 `dataLayer` 不出现 `ws_like`

## ADDED Requirements

### Requirement: 点赞与取消点赞推送 ws_like

已同意的用户成功点赞或取消点赞一个软件或一个 Pack 时，站点 MUST 推送一条 `ws_like`。成功指服务端确认点赞状态已经改变。`like_action` MUST 为 `like` 或 `unlike`。`like_type` MUST 为 `app` 或 `pack`。软件 MUST 带 `app_id`，且 MUST NOT 带 `pack_id`。Pack MUST 带 `pack_id`，且 MUST NOT 带 `app_id`。`app_id` MUST 为该软件的包标识，`pack_id` MUST 为该 Pack 的标识。每次成功操作只推一条。

未登录用户点击点赞后先登录，登录完成后自动执行的点赞成功时，站点 MUST 推送 `like_action` 为 `like` 的记录。请求失败、服务端表示目标已经是点赞状态、只打开登录窗口、登录被取消，MUST NOT 推送。记录 MUST NOT 包含点赞计数。

#### Scenario: 点赞软件

- **WHEN** 已同意的用户在软件详情成功点赞该软件
- **THEN** `dataLayer` 出现一条 `ws_like`，`like_action` 为 `like`，`like_type` 为 `app`，`app_id` 为该软件的包标识，且没有 `pack_id`

#### Scenario: 取消点赞 Pack

- **WHEN** 已同意的用户在 Pack 详情成功取消点赞该 Pack
- **THEN** `dataLayer` 出现一条 `ws_like`，`like_action` 为 `unlike`，`like_type` 为 `pack`，`pack_id` 为该 Pack 的标识，且没有 `app_id`

#### Scenario: 登录后自动完成点赞

- **WHEN** 已同意的未登录用户点击软件的点赞，完成登录后页面自动完成点赞并成功
- **THEN** `dataLayer` 出现一条 `like_action` 为 `like` 的 `ws_like`

#### Scenario: 已点过赞时不推送

- **WHEN** 已同意的用户点赞一个软件，服务端表示该用户早已点赞
- **THEN** `dataLayer` 不出现 `ws_like`

#### Scenario: 请求失败不推送

- **WHEN** 已同意的用户取消点赞一个 Pack，请求失败
- **THEN** `dataLayer` 不出现 `ws_like`

#### Scenario: 只打开登录窗口不推送

- **WHEN** 已同意的未登录用户点击点赞，随后关闭登录窗口而没有登录
- **THEN** `dataLayer` 不出现 `ws_like`
