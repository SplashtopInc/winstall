## MODIFIED Requirements

### Requirement: 已找到且有货架的 App 详情输出一条货架路径

当 App 详情页已找到对应应用，且该应用在货架顺序中至少有一个已知货架时，系统 MUST 输出恰好一条 `BreadcrumbList`。层级 MUST 为：`winstall`（`/`）→ `Apps`（`/category`）→ 所选货架展示名（`/category/<slug>`）→ 应用显示名称（`/apps/:id`）。

所选货架 MUST 为该应用货架列表按既有货架顺序排列后的第一项。系统 MUST NOT 为同一 App 详情输出多条 `BreadcrumbList`。中间级 MUST 使用 `/category` 与 `/category/<slug>`，MUST NOT 用 `/apps` 充当 Apps 这一级。

当应用没有任何已知货架时，系统 MUST NOT 输出 `BreadcrumbList`。未找到应用或仍处于尚未拿到应用数据的回退加载态时，系统 MUST NOT 输出 `BreadcrumbList`。已找到应用时，既有 `SoftwareApplication` JSON-LD、文档标题与 `/apps/:id` 公开路径规则 MUST 保持不变。

#### Scenario: 单货架应用写出四级

- **WHEN** 用户打开已找到应用的详情页，显示名称为 `VLC`，公开标识为 `VideoLAN.VLC`，且货架仅含 `browser`
- **THEN** 文档中 MUST 存在一份 `BreadcrumbList`，末两项 `name` 依次为 `Browsers` 与 `VLC`，对应 `item` 为 `/category/browser` 与 `/apps/VideoLAN.VLC` 的绝对地址

#### Scenario: 多货架只取货架顺序第一条

- **WHEN** 已找到应用的分类包含 `documents`、`development` 与 `game`
- **THEN** `BreadcrumbList` MUST 恰好一条，货架级 `name` MUST 为 `Developer Tools`（货架顺序中 `development` 先于 `documents` 与 `game`），且 MUST NOT 再为 `Office` 或 `Games` 另写一份 `BreadcrumbList`

#### Scenario: 无货架不输出面包屑

- **WHEN** 已找到应用的分类不含任何已知货架
- **THEN** 文档 MUST NOT 包含 `@type` 为 `BreadcrumbList` 的 JSON-LD

#### Scenario: 未找到与骨架回退不输出面包屑

- **WHEN** 详情页判定应用不存在，或仍在回退加载且尚未拿到应用数据
- **THEN** 文档 MUST NOT 包含 `@type` 为 `BreadcrumbList` 的 JSON-LD

#### Scenario: AI 与其它货架并存时取 AI

- **WHEN** 已找到应用的分类包含 `ai` 与 `development`
- **THEN** `BreadcrumbList` MUST 恰好一条，货架级 `name` MUST 为 `AI Tools`、`item` 为 `/category/ai` 的绝对地址（货架顺序中 `ai` 为第一个货架）
