# home-trending Specification

## Purpose

首页 Discover 从公开 API 展示 App 周热度榜，以及来自 `GET /packs/trending` 的 Featured Packs；某一侧 `data` 为空则不渲染该块；顶部轮播只展示独立抽签的广告幻灯片，不包含周榜 App 或 Featured pack。
## Requirements
### Requirement: 首页读取周热度榜

首页生成或再验证时，系统 MUST 向运行时 API origin 请求 `GET /apps/trending` 与 `GET /packs/trending`。这些请求 MUST 省略 `Authorization`、`AuthKey` 和 `AuthSecret`。首页 MUST NOT 用 analytics track 或日桶聚合自行算名次。某一侧读取失败 MUST 视为该侧 `data` 为空数组，且 MUST NOT 因此让整页失败。

#### Scenario: 首页读取两个 trending 接口

- **WHEN** 首页正在生成或再验证，且已配置 API origin
- **THEN** 系统 MUST 在该 origin 上调用 `GET /apps/trending` 与 `GET /packs/trending`，且不带用户或服务凭证

#### Scenario: trending 失败不导致首页空白

- **WHEN** 任一 trending 请求失败
- **THEN** 首页 MUST 仍渲染导航、轮播（若有幻灯片）及其余可用区块，并将失败的那一侧视为无条目

### Requirement: 空榜不展示对应板块

仅当 App 榜成功读到至少一条 `data` 时，首页 MUST 渲染 Trending Apps。仅当 Pack 榜成功读到至少一条 `data` 时，首页 MUST 渲染 Featured Packs。两块 MUST 独立隐藏。

#### Scenario: App 空榜只隐藏 App 板块
- **WHEN** App trending 的 `data` 为空或读取失败，且 Pack trending 的 `data` 有条目
- **THEN** 首页 MUST 省略 Trending Apps，且 MUST 仍展示 Featured Packs

#### Scenario: Pack 空榜只隐藏 Pack 板块
- **WHEN** Pack trending 的 `data` 为空或读取失败，且 App trending 的 `data` 有条目
- **THEN** 首页 MUST 省略 Featured Packs，且 MUST 仍展示 Trending Apps

#### Scenario: 两侧皆空则两块都不出现
- **WHEN** 两次 trending 读取均为空或失败
- **THEN** 首页 MUST 省略这两个周榜板块

### Requirement: 周榜卡片展示终身互动计数

当统计展示开关打开时，已渲染的 Trending Apps 卡 MUST 从该条目周榜 payload 读取终身 `viewCount`、`downloadCount`、`likeCount`。MUST NOT 用短名 `views`、`downloads`、`likes` 替代这三项。对每一项，仅当精确数值大于或等于 `100` 时 MUST 展示该指标；小于 `100`、缺省、非数字或缺失 MUST NOT 展示该指标（含 `0`）。三项皆不足阈值时，该卡 MUST NOT 渲染计数行。开关关闭时，该卡 MUST NOT 渲染计数行。凡展示出的数字 MUST 遵循 `engagement-count-format` 的紧凑单位（小于 1000 为精确整数，大于或等于 1000 为一位小数的 `K` / `M` / `B`，不加 `+`）。已渲染的 Featured Packs 卡片 MUST NOT 展示上述三项计数或计数行，且不因开关打开而展示。首页顶部轮播若展示同一套计数，MUST 使用同一格式、同一阈值，且同样受该开关约束。

#### Scenario: 周榜条目展示 like、download、view

- **WHEN** 统计展示开关打开，且用户看到已渲染的 Trending Apps，且某条目的 `viewCount`、`downloadCount`、`likeCount` 均大于或等于 `100`
- **THEN** 该条 MUST 可见这三项数字，且 MUST NOT 使用短名 `views`、`downloads`、`likes`

#### Scenario: Trending Apps 低于阈值不展示单项

- **WHEN** 统计展示开关打开，且用户看到已渲染的 Trending Apps，且某条目 `viewCount` 为 `240`、`downloadCount` 为 `80`、`likeCount` 为 `0`
- **THEN** 该条 MUST 展示 views 为 `240`，MUST NOT 展示 downloads 或 likes

#### Scenario: Trending Apps 三项皆低于阈值则无计数行

- **WHEN** 用户看到已渲染的 Trending Apps，且某条目三项终身计数均小于 `100`
- **THEN** 该卡 MUST NOT 渲染计数行

#### Scenario: Featured Packs 不展示互动计数

- **WHEN** 用户看到已渲染的 Featured Packs
- **THEN** 每张卡 MUST NOT 展示 `viewCount`、`downloadCount`、`likeCount` 或等价计数行

#### Scenario: 开关关闭时周榜不展示计数

- **WHEN** 统计展示开关关闭，且用户看到已渲染的 Trending Apps
- **THEN** 每张卡 MUST NOT 渲染计数行

### Requirement: Trending Apps 为可勾选的扁平卡

Trending Apps MUST 按 API 的 `rank` 顺序展示，最多 16 条，桌面为每行 4 卡的网格。每张卡 MUST 展示名称和目录图标（MUST NOT 使用精选 Popular Apps 的 `img` 资源）。卡片 MUST NOT 展示 `#N` 或其它可见名次。选中控件 MUST 默认隐藏，在卡片 hover（或触控设备上始终）可见，风格与现有 PrettyApp 勾选一致；激活 MUST 把该 App 加入或移出首页现有安装脚本选择集。激活应用身份 MUST 进入该 App 详情页。首页 MUST NOT 渲染 Popular Apps 板块。

#### Scenario: 按接口名次展示卡
- **WHEN** App trending 的 `data` 含多条
- **THEN** 该板块 MUST 按 `rank` 顺序展示，且名称可见，MUST NOT 在卡片上展示 `#N`

#### Scenario: App 板块最多展示 16 条
- **WHEN** App trending 的 `data` 超过 16 条
- **THEN** 该板块 MUST 只按 `rank` 展示前 16 条

#### Scenario: 用户可将周榜 App 加入安装选择
- **WHEN** 用户激活某张周榜 App 的勾选控件
- **THEN** 该 App MUST 进入首页现有的安装脚本选择集

#### Scenario: 首页不展示 Popular Apps
- **WHEN** 用户打开首页
- **THEN** 页面 MUST NOT 渲染 Popular Apps 板块

### Requirement: Featured Packs 使用与 App 卡同底的合集卡

Featured Packs MUST 用卡片渲染每条：标题、描述、内含应用列表。标题 MUST 最多占一行，超出 MUST 不换行并以省略号截断。描述 MUST 固定占两行，超出 MUST 以省略号截断，短于两行时仍保留两行高度，使各卡头部高度一致。应用预览区 MUST 固定保留 5 个应用行和一行 “+n more” 的高度；不足 5 个应用时空行仍占位，没有溢出时 “+n more” MUST 不展示文字但仍保留该行高度。整卡背景 MUST 使用与首页 Trending Apps 卡相同的 `var(--card-bg)`，MUST NOT 使用彩色渐变头。板块 MUST 按 API 的 `rank` 顺序展示，最多 8 条。整张卡 MUST 可激活并进入 Pack 详情，MUST NOT 再单独展示 View Pack 文案。卡片 MUST 使用当前 Pack 的 `name` / `description`，MUST NOT 写死 pack id 列表。卡片 MUST NOT 展示 `#N this week`、`this week` 或其它周次名次。卡片 MUST NOT 展示终身 `viewCount`、`downloadCount`、`likeCount` 或计数行。已渲染板块的标题 MUST 为 `Featured Packs`，副标题 MUST 为 `Collections you can install as a set.` MUST NOT 使用 `Trending Packs` 作为板块标题。

#### Scenario: Pack 卡打开详情

- **WHEN** 用户激活一张 Featured Pack 卡
- **THEN** 必须进入该 Pack 的详情页

#### Scenario: Pack 板块不使用精选 id

- **WHEN** Featured Packs 渲染
- **THEN** 合集集合 MUST 来自 `GET /packs/trending` 的 `data`，MUST NOT 来自固定官方 pack id 列表

#### Scenario: Pack 板块展示精选文案

- **WHEN** Pack trending 的 `data` 有条目且板块已渲染
- **THEN** 板块 MUST 展示标题 `Featured Packs` 与副标题 `Collections you can install as a set.`，MUST NOT 展示 `Trending Packs`

#### Scenario: Pack 卡使用 App 卡同底且不展示周次名次

- **WHEN** 用户看到已渲染的 Featured Packs
- **THEN** 每张卡 MUST 含标题，标题 MUST 只占一行，描述 MUST 占两行高度，应用预览区 MUST 占 5 个应用行加一行 “+n more” 的高度，背景 MUST 与 Trending Apps 卡同为 `var(--card-bg)`，MUST NOT 展示彩色渐变头，MUST NOT 展示 `#N this week` 或 `this week`，MUST NOT 展示 View Pack 文案，且 MUST NOT 展示终身互动计数行

#### Scenario: Pack 板块最多展示 8 条

- **WHEN** Pack trending 的 `data` 超过 8 条
- **THEN** 该板块 MUST 只按 `rank` 展示前 8 条

### Requirement: 首页顶部展示单条地区广告

首页 MUST 用顶部广告区替代原先独立的首页 DonateCard。该区域按 `home-geo-banner` 只展示 1 条广告。展示哪条、何时显示、接口失败时如何兜底、A/B 实验如何分组，以及版式与链接，均以 `home-geo-banner` 为准。该区域 MUST NOT 包含 App 周榜第 1 名（`#1 this week`）幻灯片，MUST NOT 包含 Featured pack 幻灯片，MUST NOT 按 `product` 随机抽取多条广告，MUST NOT 提供上一张、下一张或自动轮播。广告 MUST 来自首页 banner 专用广告列表，MUST NOT 来自货架广告列表，也 MUST NOT 共用货架会话所选的那一条。banner 专用广告列表为空时，该区域 MUST NOT 渲染。首页 MUST NOT 在该区域之外再渲染一张独立 DonateCard。Trending Apps 与 Featured Packs 板块 MUST 仍按各自要求渲染，MUST NOT 因本要求进入该区域。

#### Scenario: 有 App 榜时出现第 1 名幻灯片
- **WHEN** App trending 的 `data` 至少有一条
- **THEN** 顶部广告区 MUST NOT 包含该第一条的 `#1 this week` 幻灯片

#### Scenario: 广告幻灯片使用首页广告池
- **WHEN** 首页 banner 专用广告列表至少有 1 条广告
- **THEN** 顶部广告区 MUST 恰好展示 1 条来自该列表的广告，其选择规则遵循 `home-geo-banner`，且与货架广告的抽签无关

#### Scenario: 首页只展示一条广告
- **WHEN** `GET /ads?placement=home` 返回的 `adIds` 中有多个 id 都在 banner 专用广告列表中
- **THEN** 顶部广告区 MUST 只展示其中 1 条（不属于实验时为第一个，属于同一实验时按 `home-geo-banner` 的分组规则选择），MUST NOT 出现翻页按钮或页码

#### Scenario: 无幻灯片则隐藏轮播
- **WHEN** 首页 banner 专用广告列表为空
- **THEN** 首页 MUST 省略顶部广告区

#### Scenario: 首页广告不重复
- **WHEN** 顶部广告区展示了广告
- **THEN** 首页 MUST NOT 同时展示原先的独立 DonateCard

