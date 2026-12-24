## REMOVED Requirements

### Requirement: 首页轮播组合第 1 名与广告
**Reason**: 首页不再按 `product` 随机抽 2 条广告轮播，改为按 `GET /ads?placement=home` 的结果只展示 1 条广告，原有的抽签、会话重抽、`banner-bg` 和 280×180 左图右文布局都不再适用。
**Migration**: 由本文件新增的「首页顶部展示单条地区广告」和 `home-geo-banner` 能力取代；原先的 `image`、`banner-bg` 字段不再被首页读取。

## ADDED Requirements

### Requirement: 首页顶部展示单条地区广告

首页 MUST 用顶部广告区替代原先独立的首页 DonateCard。该区域按 `home-geo-banner` 只展示 1 条广告。展示哪条、何时显示、接口失败时如何兜底，以及布局与链接，均以 `home-geo-banner` 为准。该区域 MUST NOT 包含 App 周榜第 1 名（`#1 this week`）幻灯片，MUST NOT 包含 Featured pack 幻灯片，MUST NOT 按 `product` 随机抽取多条广告，MUST NOT 提供上一张、下一张或自动轮播。广告 MUST 来自首页 banner 专用广告列表，MUST NOT 来自货架广告列表，也 MUST NOT 共用货架会话所选的那一条。banner 专用广告列表为空时，该区域 MUST NOT 渲染。首页 MUST NOT 在该区域之外再渲染一张独立 DonateCard。Trending Apps 与 Featured Packs 板块 MUST 仍按各自要求渲染，MUST NOT 因本要求进入该区域。

#### Scenario: 有 App 榜时出现第 1 名幻灯片
- **WHEN** App trending 的 `data` 至少有一条
- **THEN** 顶部广告区 MUST NOT 包含该第一条的 `#1 this week` 幻灯片

#### Scenario: 广告幻灯片使用首页广告池
- **WHEN** 首页 banner 专用广告列表至少有 1 条广告
- **THEN** 顶部广告区 MUST 恰好展示 1 条来自该列表的广告，其选择规则遵循 `home-geo-banner`，且与货架广告的抽签无关

#### Scenario: 首页只展示一条广告
- **WHEN** `GET /ads?placement=home` 返回的 `adIds` 中有多个 id 都在 banner 专用广告列表中
- **THEN** 顶部广告区 MUST 只展示其中第一个，MUST NOT 出现翻页按钮或页码

#### Scenario: 无幻灯片则隐藏轮播
- **WHEN** 首页 banner 专用广告列表为空
- **THEN** 首页 MUST 省略顶部广告区

#### Scenario: 首页广告不重复
- **WHEN** 顶部广告区展示了广告
- **THEN** 首页 MUST NOT 同时展示原先的独立 DonateCard
