## MODIFIED Requirements

### Requirement: 主导航 Apps 打开分类浏览

系统 MUST 在主导航 Discover 之后放置文案为 Apps 的主链接。激活该链接 MUST 导航到 `/category`。当前路径为 `/category`，或为 `/category/` 加上一个货架 slug 时，主导航该项 MUST 为选中态。货架 slug MUST 为：`ai`、`browser`、`development`、`documents`、`communication`、`utilities`、`security`、`productivity`、`cloud_storage`、`collaboration`、`entertainment`、`photo`、`game`、`screenshots`。MUST NOT 在搜索框后放置侧栏 Apps 控件。`/apps` 目录仍可通过搜索进入。

#### Scenario: 第二项 Apps 指向 /category
- **WHEN** 用户查看站点主导航
- **THEN** 第二项文案为 Apps，且目标为 `/category` 而非 `/apps`

#### Scenario: 搜索框后无 Apps 控件
- **WHEN** 用户查看站点主导航
- **THEN** 搜索框后 MUST NOT 展示导航到 `/apps` 的 Apps 控件

#### Scenario: 货架路径上 Apps 为选中态
- **WHEN** 用户位于 `/category/browser`
- **THEN** 主导航 Apps MUST 为选中态

#### Scenario: AI 货架路径上 Apps 为选中态
- **WHEN** 用户位于 `/category/ai`
- **THEN** 主导航 Apps MUST 为选中态

### Requirement: 分类页一次只展示一个分类

在 `/category` 与 `/category/<slug>` 上，系统 MUST 展示固定分类标签（文案左侧为对应 Feather 图标），以及当前分类的应用网格。标签 slug 与顺序 MUST 为：`all`、`ai`、`browser`、`development`、`documents`、`communication`、`utilities`、`security`、`productivity`、`cloud_storage`、`collaboration`、`entertainment`、`photo`、`game`、`screenshots`。MUST NOT 包含 `social_media` 或 `others`。路径中没有货架 slug，或 slug 不是上述 14 个货架之一时，默认激活分类 MUST 为 `all`，地址 MUST 为 `/category`。`all` MUST 不做分类过滤，展示全量目录。应用卡片 MUST 使用与 `/apps` 目录相同的列表卡片（既有 `SingleApp` 可选中）。网格中的应用卡片 MUST 只来自当前分类（`all` 为未过滤目录）。页面 MUST NOT 展示分类标题、应用总数或页内搜索框。

#### Scenario: 默认分类为 all
- **WHEN** 用户打开 `/category`
- **THEN** all 标签为激活态，网格中的应用卡片为未按分类过滤的应用

#### Scenario: 切换标签更换网格
- **WHEN** 用户激活 development 标签
- **THEN** 地址为 `/category/development`，网格中的应用卡片仅为 `development` 的应用，且 Load more 从该分类第一页重新开始

#### Scenario: AI 为第一个货架标签
- **WHEN** 用户打开 `/category`
- **THEN** 分类标签依次为 All、AI Tools、Browsers 等，AI Tools 标签左侧为对应 Feather 图标

### Requirement: 首页展示五个常用分类入口

首页 MUST 在轮播与 Trending Apps 之间展示标题为 Top Categories 的五个固定分类卡片，slug 与顺序 MUST 为：`ai`、`browser`、`development`、`documents`、`communication`。展示名 MUST 与分类页 `CATEGORY_LABELS` 一致。MUST NOT 包含 `all`。MUST NOT 展示该板块副标题。激活某一入口 MUST 导航到 `/category/<slug>`，且分类页 MUST 激活对应标签。MUST NOT 为该板块额外请求分类发现接口。

#### Scenario: 首页五个入口
- **WHEN** 用户查看首页
- **THEN** 轮播与 Trending Apps 之间可见标题 Top Categories，以及 AI Tools、Browsers、Developer Tools、Office、Communication 五张卡片，且无该板块副标题

#### Scenario: 点击入口选中分类
- **WHEN** 用户激活首页 Developer Tools 入口
- **THEN** 系统导航到 `/category/development`，且 development 标签为激活态

#### Scenario: 点击 AI 入口
- **WHEN** 用户激活首页 AI Tools 入口
- **THEN** 系统导航到 `/category/ai`，且 ai 标签为激活态

### Requirement: 货架深链使用路径

14 个货架的公开地址 MUST 为 `/category/<slug>`。`<slug>` MUST 与分类标签中除 `all` 以外的 slug 一致，包含下划线，MUST NOT 改写成连字符。All MUST 只使用 `/category`。系统 MUST NOT 把 `/category/all` 当作 All 的稳定地址。站内指向某个货架的链接 MUST 使用对应路径，MUST NOT 使用 `category` 查询参数。用户激活 `all` 时，地址 MUST 为 `/category`。用户激活其它标签时，地址 MUST 为 `/category/<slug>`。分类页 MUST NOT 把 `category` 查询参数写回地址栏。canonical、Open Graph 与 Twitter 的页面地址 MUST 为当前这条路径，MUST NOT 带查询参数。路径多于一段，或唯一一段不是货架 slug 时，系统 MUST 将地址改为 `/category` 并激活 `all`。

#### Scenario: 打开浏览器货架

- **WHEN** 用户打开 `/category/browser`
- **THEN** browser 标签为激活态，且 canonical 为 `/category/browser`

#### Scenario: 下划线 slug 保持原样

- **WHEN** 用户打开 `/category/cloud_storage`
- **THEN** cloud_storage 标签为激活态，地址仍为 `/category/cloud_storage`

#### Scenario: all 路径回到裸分类页

- **WHEN** 用户打开 `/category/all`
- **THEN** 地址变为 `/category`，且 all 标签为激活态

#### Scenario: 无法识别的路径回到 All

- **WHEN** 用户打开 `/category/not-a-shelf`
- **THEN** 地址变为 `/category`，且 all 标签为激活态

#### Scenario: 打开 AI 货架

- **WHEN** 用户打开 `/category/ai`
- **THEN** ai 标签为激活态，网格中的应用卡片仅为 `ai` 的应用，且 canonical 为 `/category/ai`

### Requirement: 分类文档标题按货架区分

`/category` 的文档标题 MUST 为 `Apps by Category - winstall`。`/category/<slug>` 的文档标题 MUST 为该 slug 的现有展示名、` - `、然后是 `winstall`。`browser` 的文档标题 MUST 为 `Browsers - winstall`。`development` 的文档标题 MUST 为 `Developer Tools - winstall`。页面上的 `meta name="title"`、Open Graph 标题与 Twitter 标题 MUST 使用这同一字符串。meta description MUST 仍为分类页现有的那一句。页面 MUST NOT 为此增加分类标题。

#### Scenario: All 标题不变

- **WHEN** 用户打开 `/category`
- **THEN** 文档标题 MUST 为 `Apps by Category - winstall`

#### Scenario: 货架标题使用展示名

- **WHEN** 用户打开 `/category/development`
- **THEN** 文档标题 MUST 为 `Developer Tools - winstall`

#### Scenario: AI 货架标题

- **WHEN** 用户打开 `/category/ai`
- **THEN** 文档标题 MUST 为 `AI Tools - winstall`
