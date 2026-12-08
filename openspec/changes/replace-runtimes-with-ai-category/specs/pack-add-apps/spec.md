## MODIFIED Requirements

### Requirement: 弹窗默认按分类浏览

在 Pack 详情的 Add Apps 弹窗中，当搜索框没有已提交查询时，系统 MUST 在工具行右侧提供分类下拉（slug 与顺序为 `all`、`ai`、`browser`、`development`、`documents`、`communication`、`utilities`、`security`、`productivity`、`cloud_storage`、`collaboration`、`entertainment`、`photo`、`game`、`screenshots`），左侧为搜索框，并展示仅当前分类的应用网格。默认选中分类 MUST 为 `all`。`all` MUST 不做分类过滤。网格 MUST 为四列（窄视口自适应），每批 MUST 请求 `limit` 为 56。当 `total` 大于已展示条数时 MUST 展示 Load more；激活 Load more MUST 追加下一页且不得替换已展示卡片。更换分类 MUST 丢弃上一列表并从该分类第一页重新加载。系统 MUST NOT 在弹窗中展示分类标签条、Prev/Next 翻页按钮、左右键翻页提示或「第 x 页」计数条。关闭后再次打开 MUST 回到 `all` 且空搜索。

#### Scenario: 打开弹窗默认 all

- **WHEN** 用户打开 Add Apps 弹窗且搜索框为空
- **THEN** 分类下拉显示 All，网格为未按分类过滤的应用，且出现 Load more 当全量目录超过第一批

#### Scenario: 切换分类重置列表

- **WHEN** 用户在分类下拉中选择 development 且搜索框没有已提交查询
- **THEN** 网格仅展示 `development` 的应用，且 Load more 从该分类第一页重新开始

#### Scenario: 下拉中 AI 紧跟 All

- **WHEN** 用户打开 Add Apps 弹窗的分类下拉
- **THEN** 选项依次为 All、AI Tools、Browsers 等
