# app-detail-availability Specification

## Purpose

规定应用详情页 `/apps/:id` 在应用存在、应用不存在与 winstall-api 故障三种情况下返回的 HTTP 状态与页面内容，使短暂故障不会让可用页面消失，也不会让不存在的应用以正常页面的身份被收录。

## Requirements

### Requirement: 不存在的应用返回 404

当 `GET /apps/:id` 返回 404 时，系统 MUST 以 HTTP 404 响应公开路径 `/apps/:id`，MUST NOT 重定向。浏览器加载完成后，页面 MUST 显示既有的 `App not found` 内容，包括所请求的 id 与相似应用推荐（若有），文档标题 MUST 为 `App not found | winstall`。从站内链接进入时，页面内容与标题 MUST 与直接打开时相同。其他不存在的路径 MUST 继续显示通用 404 内容。

#### Scenario: 直接打开不存在的应用

- **WHEN** 用户或爬虫请求 `/apps/Nope.DoesNotExist`，且 `GET /apps/Nope.DoesNotExist` 返回 404
- **THEN** 响应状态为 404，地址不变；浏览器加载完成后显示 `App not found` 内容与 id `Nope.DoesNotExist`

#### Scenario: 从站内链接进入不存在的应用

- **WHEN** 用户在站内点击指向不存在应用的链接
- **THEN** 页面显示 `App not found` 内容与该 id，文档标题为 `App not found | winstall`

#### Scenario: 其他不存在的路径不受影响

- **WHEN** 用户打开 `/no-such-page`
- **THEN** 响应状态为 404，页面显示通用 404 内容，MUST NOT 显示 `App not found` 内容

### Requirement: 不可能是包 id 的地址不请求接口

winget 包 id 至少含一个点号。当 `/apps/:id` 的 `id` 不含点号时，系统 MUST 以 HTTP 404 响应，且 MUST NOT 为生成该页面请求 winstall-api 的应用详情。

#### Scenario: id 与接口的其他路径重名

- **WHEN** 用户打开 `/apps/trending`
- **THEN** 响应状态为 404，页面 MUST NOT 是错误页，也 MUST NOT 是应用详情

### Requirement: 接口故障时保留可用页面

`GET /apps/:id` 超时、网络失败、返回 404 以外的错误状态，或返回的内容不是应用时，系统 MUST 视为故障，MUST NOT 视为应用不存在。该应用页此前已成功生成时，系统 MUST 继续以 HTTP 200 返回上一次成功的内容。接口恢复后，系统 MUST 在后续访问中自动更新页面，无需重新部署。

#### Scenario: 已生成页面遇到 5xx

- **WHEN** 某应用页已成功生成且缓存过期，此时 `GET /apps/:id` 返回 500
- **THEN** 访问该页仍返回 200 与上一次成功的应用内容，MUST NOT 出现 `App not found`

#### Scenario: 已生成页面遇到超时

- **WHEN** 某应用页已成功生成且缓存过期，此时 `GET /apps/:id` 超时
- **THEN** 访问该页仍返回 200 与上一次成功的应用内容

#### Scenario: 接口恢复后自动更新

- **WHEN** 故障期间一直返回旧内容的应用页，在接口恢复后再次被访问
- **THEN** 页面在后续访问中更新为接口的最新内容

### Requirement: 无可用页面时返回可重试的 500

接口故障且该应用页从未成功生成时，系统 MUST 以 HTTP 500 响应，并显示说明服务暂时不可用、可重试、可返回首页的错误页。系统 MUST NOT 把该结果缓存为应用不存在；接口恢复后，再次访问 MUST 能得到正常的应用页。错误页 MUST NOT 展示接口地址、堆栈或接口返回的原文。

#### Scenario: 首次访问遇到故障

- **WHEN** 用户首次打开尚未生成的 `/apps/:id`，且 `GET /apps/:id` 返回 500
- **THEN** 响应状态为 500，页面显示带重试与返回首页入口的错误页，MUST NOT 出现 `App not found`

#### Scenario: 恢复后重试成功

- **WHEN** 用户在上述错误页上重试，且接口已恢复
- **THEN** 响应状态为 200，页面显示该应用详情
