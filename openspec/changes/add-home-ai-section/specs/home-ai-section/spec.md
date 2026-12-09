## Purpose

在首页为 AI 货架提供一个独占一行的聚焦板块，让用户不进入分类页也能发现 AI 类应用、直接勾选加入安装列表，并一键进入 AI 货架。

## ADDED Requirements

### Requirement: 首页读取 AI 货架前七个应用

首页生成或再验证时，系统 MUST 请求 `GET /apps/categories/ai`，带 `offset` 为 0、`limit` 为 7，MUST NOT 发送 `sort`。系统 MUST 使用 `{ total, offset, limit, data }` 中的 `data`，并保持接口返回顺序。该请求失败 MUST 视为 `data` 为空数组，且 MUST NOT 让整页失败。

#### Scenario: 首页请求 AI 货架

- **WHEN** 首页正在生成或再验证，且已配置 API origin
- **THEN** 系统 MUST 调用 `GET /apps/categories/ai`，`offset` 为 0、`limit` 为 7，且不带 `sort`

#### Scenario: AI 货架失败不影响首页

- **WHEN** `GET /apps/categories/ai` 请求失败
- **THEN** 首页 MUST 仍渲染导航、轮播、Top Categories 及其余可用区块

### Requirement: AI 货架为空时不展示 AI 板块

仅当 AI 货架读到至少一个应用时，首页 MUST 渲染 AI 板块。为空或读取失败时，系统 MUST 省略整个板块，MUST NOT 保留空白占位。

#### Scenario: 空货架隐藏板块

- **WHEN** AI 货架的 `data` 为空或读取失败
- **THEN** 首页 MUST NOT 渲染 AI 板块，Top Categories 之后紧接下一个可用板块

### Requirement: AI 板块独占一行并位于 Top Categories 之后

AI 板块 MUST 位于 Top Categories 之后、周榜板块（Trending Apps、Featured Packs）之前，并占满页面内容宽度。宽视口下板块 MUST 左右分栏：左侧为聚焦应用，右侧为应用列表。窄视口下两栏 MUST 上下排列，聚焦应用在上。Top Categories MUST NOT 因此增加 AI 卡片。

#### Scenario: 板块位置

- **WHEN** 用户打开首页，且 AI 货架与 App 周榜均有数据
- **THEN** 页面依次为 Top Categories、AI 板块、Trending Apps，且 Top Categories 仍为 Browsers、Developer Tools、Office、Communication、Utilities 五张卡片

### Requirement: 聚焦应用展示 AI 货架第一个应用

聚焦应用 MUST 为 AI 货架接口返回的第一个应用。系统 MUST 展示文案为 AI pick 的标签、该应用的目录图标与名称；发行方与描述有值时 MUST 展示，无值时 MUST 省略。描述 MUST 最多显示三行。激活应用图标或名称 MUST 进入该应用详情页 `/apps/:id`。系统 MUST 提供 Select 与 Details 两个操作：激活 Select MUST 把该应用加入首页现有安装脚本选择集，应用已选中时该按钮 MUST 显示为 Selected 且再次激活 MUST 将其移出；激活 Details MUST 进入该应用详情页。

#### Scenario: 聚焦第一个应用

- **WHEN** AI 货架按接口顺序返回 Ollama、ChatGPT、Claude
- **THEN** 聚焦位展示 Ollama，ChatGPT 与 Claude 出现在右侧列表

#### Scenario: Select 加入与移出

- **WHEN** 用户激活聚焦应用的 Select
- **THEN** 该应用进入安装选择集，按钮显示为 Selected；再次激活后该应用移出选择集，按钮恢复为 Select

#### Scenario: 无描述时省略

- **WHEN** 聚焦应用没有描述
- **THEN** 聚焦位 MUST NOT 渲染空的描述段落，其余内容照常展示

### Requirement: 右侧列表展示其余 AI 应用并链接 AI 货架

右侧 MUST 展示标题 AI Tools，标题左侧为与分类页 AI Tools 标签相同的图标；并 MUST 展示文案为 Browse all 的链接，激活后导航到 `/category/ai`。列表 MUST 为 AI 货架第 2 至第 7 个应用（最多 6 个），按接口顺序，宽视口两列、窄视口一列。每项 MUST 展示目录图标、名称，发行方有值时展示发行方。每项的选中控件 MUST 默认隐藏，在该项 hover 或获得焦点时可见，触控设备上始终可见；激活 MUST 把该应用加入或移出首页安装脚本选择集，已选中项 MUST 有可见的选中态。激活应用身份 MUST 进入该应用详情页。当 AI 货架只有一个应用时，列表为空，但标题与 Browse all MUST 仍展示。

#### Scenario: Browse all 进入 AI 货架

- **WHEN** 用户激活 AI 板块的 Browse all
- **THEN** 系统导航到 `/category/ai`，且 ai 标签为激活态

#### Scenario: 列表最多六个

- **WHEN** AI 货架返回 7 个应用
- **THEN** 聚焦位展示第 1 个，右侧列表按接口顺序展示第 2 至第 7 个

#### Scenario: 勾选列表应用

- **WHEN** 用户激活列表中某个应用的选中控件
- **THEN** 该应用进入首页安装脚本选择集，且该项显示选中态

#### Scenario: 只有一个应用

- **WHEN** AI 货架只返回一个应用
- **THEN** 聚焦位展示该应用，右侧仍展示 AI Tools 标题与 Browse all，列表为空
