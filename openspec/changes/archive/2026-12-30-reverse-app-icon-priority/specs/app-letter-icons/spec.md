# Spec Delta

## MODIFIED Requirements

### Requirement: 空图标字段展示单字母占位

当应用去掉首尾空白后的 `icon` 为空时，系统 MUST 在应用图标位置展示恰好一个字符的字母图标。字符 MUST 优先取应用名中第一个可见字符（Unicode 字母、十进制数字或 CJK 表意文字），跳过空白与 `.`、`-`、`+` 等分隔符；拉丁字母 MUST 以大写展示；CJK 字符 MUST 原样展示。应用名抽不出可见字符时，MUST 改用应用 `_id` 最后一个点分段中的第一个可见字符。所有使用该图标槽位的界面 MUST 使用同一套单字符规则，MUST NOT 按卡片尺寸改为两个字符。字母图标的底色 MUST 由应用 `_id` 稳定派生，同一 `_id` 在刷新后 MUST 保持同一底色。字母图标 MUST 填满既有图标槽的方形占位，圆角与相邻真图标一致，MUST NOT 使用用户头像那种圆形。图标作为名称旁的装饰时 MUST 对辅助技术隐藏，MUST NOT 再朗读一遍应用名。

#### Scenario: 英文名取首个字母

- **WHEN** 某应用没有可用 `icon` 字段，名称为 `Visual Studio Code`
- **THEN** 图标槽展示单个大写字母 `V`，而不是包装盒图

#### Scenario: 数字与 CJK 可作为单字

- **WHEN** 某应用没有可用 `icon` 字段，名称为 `7-Zip` 或 `微信`
- **THEN** 图标槽分别展示 `7` 或 `微`

#### Scenario: 名字无效时回退到 id 分段

- **WHEN** 某应用没有可用 `icon` 字段，名称抽不出可见字符，且 `_id` 为 `Publisher.AppName`
- **THEN** 图标槽展示从最后一段取出的单个字符 `A`

#### Scenario: 连字都抽不出时仍用包装盒

- **WHEN** 某应用没有可用 `icon` 字段，且名称与 `_id` 都抽不出可见字符
- **THEN** 图标槽展示既有包装盒占位图

## REMOVED Requirements

### Requirement: 坏图不改为字母图标
**Reason**: 已退役本地精选图与图标覆盖机制，该需求下的「有本地精选图时不用字母」场景不再适用，拆分为仅依据 `icon` 字段的新需求。
**Migration**: 由新增需求「有 icon 字段但无法加载时不用字母图标」替代。

## ADDED Requirements

### Requirement: 有 icon 字段但无法加载时不用字母图标

当应用已有非空 `icon` 字段（文件名或外链地址），系统 MUST 仍尝试展示真图。无法解析地址或图片加载失败时 MUST 展示既有包装盒占位图，MUST NOT 改为字母图标。

#### Scenario: 图标地址加载失败

- **WHEN** 某应用带有非空 `icon`，且图片加载失败
- **THEN** 图标槽展示包装盒占位图，而不是字母
