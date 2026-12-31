## MODIFIED Requirements

### Requirement: 分类货架只在第一个应用后展示一条广告

当分类浏览页（`/category` 或 `/category/<货架 slug>`）正在展示应用网格，且 banner 广告列表不为空时，系统 MUST 在当前已展示列表的第 1 个应用卡片之后插入恰好一格广告。该位置对应应用下标 `index === 0`（从 0 起）。系统 MUST NOT 把广告格算进下标，MUST NOT 在其它下标再插入广告。Load more 追加应用时 MUST NOT 再插入广告。广告 MUST 只占网格的一格，MUST NOT 横跨整行。广告 MUST 按 `list-detail-ads` 以列表卡片展示，其来源与选择规则与 `/apps` 目录列表相同（`GET /ads?placement=apps-list`、与首页共用 A/B 分组），活动链接的 `utm_content` MUST 为 `apps-list-<编号>`。确定广告之前，该格 MUST 显示与 App 卡片同高的占位。banner 广告列表为空时，系统 MUST NOT 为广告保留空格。骨架、空列表与错误态 MUST NOT 插入广告。更换分类后列表替换，广告 MUST 只跟在新列表的第 1 个应用之后，且 MUST 是更换前已展示的同一条广告。

#### Scenario: 第一个应用后只有一张广告

- **WHEN** 当前分类已展示应用，且 banner 广告列表不为空
- **THEN** 广告只出现在第 1 个应用卡片之后，且只占一列

#### Scenario: Load more 不再加广告

- **WHEN** 用户激活 Load more 且下一批应用追加到已展示列表之后
- **THEN** 第 1 个应用之后的那一张广告仍在，追加的应用之后不再出现新广告

#### Scenario: 没有启用广告时不占格

- **WHEN** 分类网格已展示应用，且 banner 广告列表为空
- **THEN** 网格只有应用卡片，没有空白广告格

#### Scenario: 换分类后仍只跟在第一个应用后

- **WHEN** 用户从已展示广告的分类切换到另一个分类
- **THEN** 新网格只有一张广告，跟在该列表第 1 个应用之后，且与切换前是同一条

#### Scenario: 接口返回前先占格

- **WHEN** 分类网格已展示应用，`GET /ads?placement=apps-list` 尚未返回
- **THEN** 第 1 个应用之后显示一格与 App 卡片同高的占位，接口返回后该格换成广告
