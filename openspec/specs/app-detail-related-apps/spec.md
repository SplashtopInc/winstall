# app-detail-related-apps Specification

## Purpose

规定应用详情页 `/apps/:id` 底部“Related apps”区块的数据来源、服务端渲染、失败降级与缓存行为，使相关应用的内容与站内链接出现在服务端生成的 HTML 中，且任何失败都不影响详情页本身。

## Requirements

### Requirement: 相关应用出现在服务端生成的 HTML 中

在架应用的详情页由服务端生成时，系统 MUST 向 winstall-api 请求 `GET /apps/related/:id`，`:id` 与详情路径一致，`limit` 为 `4`。请求成功且有条目时，生成的 HTML MUST 包含区块标题 `Related apps` 与最多 4 张卡片，按接口返回顺序排列。每张卡片 MUST 含应用名称、发行商（若有）、图标，以及指向该应用 `/apps/:id` 的链接（`<a href>`）。浏览器加载完成后显示的内容与图标地址 MUST 与该 HTML 一致。

#### Scenario: 不执行脚本也能读到相关应用链接

- **WHEN** 爬虫请求一个在架应用的 `/apps/VideoLAN.VLC`，且生成该页时 `GET /apps/related/VideoLAN.VLC?limit=4` 成功返回 4 条
- **THEN** 响应的原始 HTML 含 `Related apps` 与这 4 个应用指向 `/apps/:id` 的链接，MUST NOT 含 `Loading related apps...`

#### Scenario: 多于四条只展示前四条

- **WHEN** 接口返回的条目多于 4 条
- **THEN** 区块 MUST 只展示前 4 条，顺序与接口返回一致

#### Scenario: 水合后内容不变

- **WHEN** 浏览器加载上述页面并完成水合
- **THEN** 区块的卡片、链接与图标地址 MUST 与原始 HTML 相同，且浏览器 MUST NOT 再请求 `GET /apps/related/:id`

### Requirement: 相关应用不影响详情页的状态与内容

生成详情页时，相关应用的请求超时、网络失败、返回任何错误状态或无法识别的内容，系统 MUST 视为“未取到”，MUST NOT 因此改变页面的 HTTP 状态或应用正文。应用是否存在、是否返回 500、是否保留上一次成功的页面，MUST 只由应用详情决定（见 `app-detail-availability`）。

#### Scenario: 相关应用接口失败

- **WHEN** 生成某在架应用页时，`GET /apps/related/:id` 返回 400
- **THEN** 响应状态为 200，页面照常含应用正文与结构化数据

#### Scenario: 应用不存在时相关应用成功也不改变 404

- **WHEN** `GET /apps/:id` 返回 404，而同一 id 的相关应用请求返回 200
- **THEN** 响应状态仍为 404，页面显示 `App not found` 内容

#### Scenario: 详情故障时仍保留旧页

- **WHEN** 某应用页已成功生成且缓存过期，重新生成时 `GET /apps/:id` 返回 500，而相关应用请求成功
- **THEN** 访问该页仍返回 200 与上一次成功的页面内容

### Requirement: 相关应用请求的等待上限

生成详情页时，系统 MUST 与应用详情同时发出相关应用请求，并且等待相关应用的时间 MUST NOT 超过 1500 ms。超过即视为未取到，页面继续生成。id 不含点号时，系统 MUST NOT 请求 `GET /apps/related/:id`。

#### Scenario: 相关应用接口不响应

- **WHEN** 首次访问一个尚未生成的在架应用页，`GET /apps/:id` 在 200 ms 内成功，而 `GET /apps/related/:id` 一直不响应
- **THEN** 页面在相关应用请求发出后约 1500 ms 内完成生成并返回 200，区块按“未取到”处理

#### Scenario: 不可能是包 id 的地址不请求

- **WHEN** 用户打开 `/apps/trending`
- **THEN** 系统 MUST NOT 请求 `GET /apps/related/trending`

### Requirement: 服务端未取到时由浏览器补请求

服务端生成页面时未取到相关应用，浏览器 MUST 在页面加载后请求同一个 `GET /apps/related/:id?limit=4`，请求 MUST NOT 携带 `Authorization`。请求返回前，页面 MAY 只显示区块标题与 `Loading related apps...`。请求成功且有条目时，区块 MUST 按第一条需求的规则展示。服务端已取到（含取到空结果）时，浏览器 MUST NOT 再请求。

#### Scenario: 服务端超时后浏览器补上

- **WHEN** 某页生成时相关应用请求超时，用户在浏览器打开该页，且浏览器的 `GET /apps/related/:id?limit=4` 成功返回 3 条
- **THEN** 区块显示这 3 个应用的卡片与链接

#### Scenario: 服务端取到空结果

- **WHEN** 生成某页时相关应用请求成功但没有条目
- **THEN** 页面 MUST NOT 显示该区块，浏览器 MUST NOT 请求 `GET /apps/related/:id`

### Requirement: 取不到相关应用时整个区块不显示

当相关应用最终没有可展示的条目时，包括服务端与浏览器两次请求都失败（例如 Qdrant 不可用）或结果为空，页面 MUST NOT 留下区块标题、加载文案、空网格或错误文案。应用正文、同发行商区块与 Pack 区块 MUST 仍按各自既有规则展示，页面的 HTTP 状态 MUST NOT 受影响。

#### Scenario: Qdrant 不可用

- **WHEN** Qdrant 不可用，生成页面时与浏览器补请求时 `GET /apps/related/:id` 都返回 400
- **THEN** 浏览器加载完成后页面不含 `Related apps` 区块，应用正文照常显示，响应状态为 200

### Requirement: 未取到相关应用的页面按正常周期缓存

生成时未取到相关应用的页面，系统 MUST 按与取到时相同的周期（3600 秒）缓存并重新生成，MUST NOT 因未取到相关应用而缩短缓存时间。

#### Scenario: 失败后的下一次重新生成

- **WHEN** 某应用页在 10:00 生成时未取到相关应用
- **THEN** 该页面在 11:00 之前 MUST NOT 因相关应用而重新生成；期间访问者看到的相关应用由浏览器补请求提供

### Requirement: 站内切换应用时区块随之更新

用户在站内从应用 A 的详情页进入应用 B 的详情页时，相关应用区块 MUST 显示 B 的相关应用或按 B 的结果隐藏，MUST NOT 继续显示 A 的相关应用。A 页面上相关应用的失败 MUST NOT 导致 B 页面的区块不显示。

#### Scenario: 点击相关应用进入另一个应用

- **WHEN** 用户在 `/apps/VideoLAN.VLC` 点击相关应用卡片进入 `/apps/clsid2.mpc-hc`
- **THEN** 区块显示 `clsid2.mpc-hc` 的相关应用，MUST NOT 显示 `VideoLAN.VLC` 的相关应用

#### Scenario: 上一个应用失败不影响下一个

- **WHEN** 应用 A 页面的相关应用在服务端与浏览器都未取到，用户随后在站内进入应用 B，且 B 的相关应用可以取到
- **THEN** B 页面显示其相关应用区块

### Requirement: 卡片勾选不因服务端渲染而多发请求

服务端渲染的相关应用卡片 MUST 保留勾选加入安装选择的功能。接口为该应用返回了描述、最新版本与发行商时，勾选 MUST NOT 为补齐这些信息再次请求该应用的详情。

#### Scenario: 勾选服务端渲染的卡片

- **WHEN** 用户勾选一张服务端渲染的相关应用卡片，且该应用在接口中有 `desc`、`latestVersion` 与 `publisher`
- **THEN** 该应用加入安装选择，浏览器 MUST NOT 请求该应用的 `GET /apps/:id`

### Requirement: 墓碑页与不存在的应用不展示相关应用

已下架应用的墓碑页 MUST NOT 展示相关应用区块，浏览器 MUST NOT 为其请求 `GET /apps/related/:id`。`App not found` 页 MUST NOT 展示相关应用区块。

#### Scenario: 打开已下架应用

- **WHEN** 用户打开一个 `deletedAt` 非空的应用的 `/apps/:id`
- **THEN** 页面为墓碑页，MUST NOT 含 `Related apps` 区块，浏览器 MUST NOT 请求 `GET /apps/related/:id`

#### Scenario: 打开不存在的应用

- **WHEN** 用户打开 `/apps/Nope.DoesNotExist`，且 `GET /apps/Nope.DoesNotExist` 返回 404
- **THEN** 页面 MUST NOT 含 `Related apps` 区块
