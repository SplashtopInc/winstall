# apps-list-indexing Specification

## Purpose

规定 `/apps` 列表页在不同查询范围下向搜索引擎声明的索引指令：带查询的搜索与筛选结果页不进入索引，但允许沿其链接发现应用详情页；全量目录保持可索引。

## Requirements

### Requirement: 带查询的 /apps 结果页声明 noindex, follow

当请求 `/apps` 且查询参数 `q` 去除首尾空白后非空时（包括 `tags:` 标签筛选、`publisher:` 发行商筛选、关键词搜索以及任意其他文本），系统 MUST 在该页的 HTTP 响应中带 `X-Robots-Tag: noindex, follow` 响应头。客户端水合完成后，文档 `<head>` MUST 含且仅含一个 `<meta name="robots">`，其 `content` 为 `noindex, follow`；列表因 API 请求失败而显示错误页时也 MUST 如此。系统 MUST NOT 为此改变页面 URL、MUST NOT 重定向，canonical MUST 仍为 `/apps`。

#### Scenario: 标签筛选页带 noindex 响应头

- **WHEN** 爬虫请求 `/apps?q=tags: reading-ruler`
- **THEN** 响应状态为 200，响应头含 `X-Robots-Tag: noindex, follow`，且 canonical 为 `https://winstall.app/apps`

#### Scenario: 发行商筛选页带 noindex 响应头

- **WHEN** 爬虫请求 `/apps?q=publisher: IRCCloud Ltd.`（含 URL 编码形式，如 `publisher%3A+IRCCloud+Ltd.`）
- **THEN** 响应头含 `X-Robots-Tag: noindex, follow`

#### Scenario: 关键词搜索页带 noindex 响应头

- **WHEN** 爬虫请求 `/apps?q=chrome`、`/apps?q=name: chrome` 或 `/apps?q=tags:`
- **THEN** 响应头含 `X-Robots-Tag: noindex, follow`

#### Scenario: 水合后文档含 robots meta

- **WHEN** 浏览器打开 `/apps?q=tags: browser` 或 `/apps?q=chrome` 并完成水合
- **THEN** 文档 `<head>` 中恰有一个 `<meta name="robots" content="noindex, follow">`

#### Scenario: API 失败的错误页仍含 robots meta

- **WHEN** 浏览器打开 `/apps?q=tags: browser`，列表请求失败，页面显示错误页
- **THEN** 文档 `<head>` 中恰有一个 `<meta name="robots" content="noindex, follow">`

#### Scenario: 页内切换到查询

- **WHEN** 用户在 `/apps` 全量目录页内点击某个标签或提交搜索，客户端路由切换到带 `q` 的 `/apps`
- **THEN** 文档 `<head>` 中出现 `<meta name="robots" content="noindex, follow">`；随后切回无 `q` 的 `/apps` 时该 meta 消失

### Requirement: 全量目录与其他路径不受查询 noindex 影响

当请求 `/apps` 时没有 `q`，或 `q` 去除首尾空白后为空时，系统 MUST NOT 因本能力添加 `X-Robots-Tag` 响应头，也 MUST NOT 输出 `noindex` 的 robots meta；`page`、`offset` 等其他查询参数 MUST NOT 触发 noindex。`/apps/:id` 等其他路径 MUST NOT 因本能力获得该响应头。

#### Scenario: 全量目录保持可索引

- **WHEN** 请求 `/apps`、`/apps?page=2` 或 `/apps?q=%20%20`
- **THEN** 响应头不含 `X-Robots-Tag`，文档不含 `noindex` robots meta

#### Scenario: 详情页不受影响

- **WHEN** 请求 `/apps/Microsoft.PowerToys?q=tags: x`
- **THEN** 响应头不含本能力添加的 `X-Robots-Tag`
