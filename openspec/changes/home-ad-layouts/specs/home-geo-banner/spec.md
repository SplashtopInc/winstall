## MODIFIED Requirements

### Requirement: 首页 banner 使用独立的广告列表

首页 banner MUST 只从 banner 专用广告列表中取广告。该列表 MUST 与货架、App 详情、Pack 列表使用的广告列表相互独立：修改其中一个 MUST NOT 影响另一个的展示。列表 MUST 至少有 1 条广告，列表中各条的 `id` MUST 互不相同。列表顺序有意义：第 1 条是兜底广告。

每条广告 MUST 提供 `id`、`product`、标题、CTA 文案、目标链接、UTM 的 campaign 与 content，MAY 声明版式和所属 A/B 实验。未声明版式的广告按 `classic` 版式展示。版式 MUST 为 `classic`、`hereThere`、`fpsHud`、`billCut` 之一。列表只提供各广告自己的文案与投放信息，其余内容如下：

- `classic`：MUST 提供副标题、配图（可以是动画 SVG 或静态图）、底色起止色；MAY 提供 eyebrow 文案及其小图标、"减少动画"时使用的静态配图和商标声明。
- `hereThere`：无其它内容。
- `fpsHud`：MUST 提供副标题。
- `billCut`：MUST 提供副标题；MAY 提供商标声明。

`hereThere`、`fpsHud`、`billCut` 插画中的固定文字（城市名与时间、参数、印章文字）属于版式本身，MUST NOT 由广告列表提供；这些文字 MUST 与对应广告标题或副标题中的说法一致。标题中的换行为分行位置，`hereThere` 与 `billCut` 把多行标题的最后一行作为强调句。

列表第 1 条 MUST NOT 属于任何 A/B 实验。同属一个实验、用于只比较版式的广告，其标题、副标题、CTA 与商标声明在忽略换行与空白后 MUST 完全相同。

#### Scenario: 修改货架广告不影响 banner

- **WHEN** 运营停用或删除了货架广告列表中的某条广告
- **THEN** 首页 banner 的候选广告和兜底广告保持不变

#### Scenario: 列表第 1 条即兜底广告

- **WHEN** banner 广告列表依次为 `sba-remote-access`、`sba_anydesk_alt`
- **THEN** 兜底广告为 `sba-remote-access`

#### Scenario: 未声明版式的广告按 classic 展示

- **WHEN** 展示的广告没有声明版式
- **THEN** banner 按 `classic` 版式展示该广告

#### Scenario: 兜底广告不参与实验

- **WHEN** 检查 banner 广告列表
- **THEN** 列表第 1 条没有声明任何 A/B 实验

#### Scenario: 只比较版式的两组文案一致

- **WHEN** `sba_anydesk_alt`（`classic`）与 `sba_bill_cut`（`billCut`）同属实验 `sba_home_ab_2`
- **THEN** 两条的标题、副标题、CTA 与商标声明在忽略换行与空白后完全相同

#### Scenario: 插画文字与标题一致

- **WHEN** `sba_bill_cut` 的印章写着 "50%"，`sba_here_there` 的插画标注 Tokyo 与 Austin
- **THEN** `sba_bill_cut` 的标题包含 "50%"，`sba_here_there` 的标题包含 "Tokyo" 与 "Austin"

### Requirement: 按接口返回的 id 选择广告

首页在浏览器中加载后 MUST 请求 `GET /ads?placement=home`，且每次进入首页都 MUST 重新请求。系统 MUST 按响应中 `adIds` 的顺序，找到第一个在 banner 广告列表中存在、且版式为前端认识的值的 id。`adIds` 中本地列表没有的 id，以及版式不被认识的 id，MUST 被跳过，且不导致报错。

- 若找到的广告不属于任何 A/B 实验，banner MUST 展示该条广告。
- 若找到的广告属于某个 A/B 实验，系统 MUST 把 `adIds` 中所有本地存在、版式可识别、且属于同一实验的广告作为该实验的候选，再按「同一实验内的分组保持不变」选出 1 条展示。

除 A/B 实验的分组记录外，系统 MUST NOT 沿用之前页面或会话保存的选择结果。

#### Scenario: 命中多个 id 时取第一个

- **WHEN** 本地列表中有两条都不属于任何实验的广告 `ad_x` 与 `ad_y`，接口返回 `{"adIds": ["ad_y", "ad_x"], "placement": "home"}`
- **THEN** banner 展示 `ad_y`

#### Scenario: 跳过本地没有的 id

- **WHEN** 接口返回 `adIds` 为 `["unknown_ad", "sba-remote-access"]`，且 `unknown_ad` 不在本地列表中
- **THEN** banner 展示 `sba-remote-access`

#### Scenario: 不同地区使用不同实验

- **WHEN** 后端为 groupA 地区返回 `adIds` 为 `["sba_anydesk_alt", "sba_bill_cut"]`，两条都属于实验 `sba_home_ab_2`，版式分别为 `classic` 和 `billCut`
- **THEN** banner 按 `sba_home_ab_2` 的分组展示其中 1 条，并以该条自己的版式渲染；`sba_home_ab_1` 的分组记录不受影响

#### Scenario: 命中实验广告时在候选中分组

- **WHEN** 接口返回 `adIds` 为 `["sba_here_there", "sba_fps_hud"]`，两条都属于实验 `sba_home_ab_1`
- **THEN** banner 只展示这两条中的 1 条，由「同一实验内的分组保持不变」决定是哪一条，而不是固定展示第一个

### Requirement: banner 展示单条广告的内容与布局

banner MUST 一次只展示 1 条广告，MUST NOT 提供上一张、下一张、页码或自动轮播。banner MUST 按该条广告的版式展示。

`classic` 版式：banner 背景 MUST 为从该条起始色到结束色的渐变，MUST NOT 再显示额外的背景装饰图。文字区 MUST 从上到下依次展示：eyebrow（若有）、标题、副标题、CTA 按钮、商标声明（若有）。没有 eyebrow 或商标声明的广告，MUST NOT 为它们留出空白。`classic` 版式 MUST NOT 显示「非 classic 版式的公共要求」中的角标。

所有版式在视口宽度大于 900px 时，文字区 MUST 在左、配图在右，二者垂直居中；视口宽度不大于 900px 时，配图 MUST 在文字区上方并水平居中。配图 MUST 作为装饰内容，对读屏软件隐藏。

`classic` 版式在系统开启"减少动画"偏好时，若该条广告提供了静态配图，MUST 展示静态配图而不是动画配图；没有提供静态配图时 MUST 展示动画配图。

#### Scenario: 带 eyebrow 的广告

- **WHEN** 展示的 `classic` 广告 eyebrow 为 "From Splashtop"，且没有商标声明
- **THEN** 标题上方显示 "From Splashtop"，CTA 下方不出现商标声明，也不留空白

#### Scenario: 带商标声明的广告

- **WHEN** 展示的 `classic` 广告商标声明为 "AnyDesk is a trademark of its respective owner."
- **THEN** 该文字显示在 CTA 按钮下方

#### Scenario: 减少动画时显示静态配图

- **WHEN** 访客的系统开启了"减少动画"，展示的 `classic` 广告同时提供了动画配图和静态配图
- **THEN** banner 只显示静态配图

#### Scenario: 窄屏配图在上

- **WHEN** 访客在宽度 375px 的视口中查看任一版式的 banner
- **THEN** 配图位于文字区上方，标题、副标题（若有）和 CTA 依次排在配图下方

## ADDED Requirements

### Requirement: 同一实验内的分组保持不变

当 banner 需要在某个 A/B 实验的候选中选择时：

- 若浏览器中保存了该实验的分组，且保存的广告 id 在本次候选中，banner MUST 展示该条广告。
- 否则系统 MUST 从本次候选中等概率随机选 1 条展示，并把"实验名 → 广告 id"保存在浏览器中，覆盖该实验原先的记录。
- 分组记录 MUST 只包含实验名和广告 id，MUST NOT 包含任何能识别访客的信息。不同实验的记录 MUST 互不影响。
- 浏览器存储不可用（例如被禁用或写入失败）时，banner MUST 仍按本次随机结果展示，且 MUST NOT 报错；此时下次进入首页可能分到另一组。
- 展示兜底广告时（见「接口无可用结果时展示列表第 1 条」），系统 MUST NOT 改写任何分组记录。

#### Scenario: 首次访问随机分组

- **WHEN** 浏览器中没有实验 `sba_home_ab_1` 的记录，接口返回 `["sba_here_there", "sba_fps_hud"]`
- **THEN** banner 展示两条中的 1 条，两条被选中的概率相同，并保存 `sba_home_ab_1 → 被选中的 id`

#### Scenario: 再次访问保持同一组

- **WHEN** 浏览器中保存了 `sba_home_ab_1 → sba_fps_hud`，接口返回 `["sba_here_there", "sba_fps_hud"]`
- **THEN** banner 展示 `sba_fps_hud`，分组记录不变

#### Scenario: 保存的广告已不在候选中

- **WHEN** 浏览器中保存了 `sba_home_ab_1 → sba_fps_hud`，接口只返回 `["sba_here_there"]`
- **THEN** banner 展示 `sba_here_there`，分组记录改为 `sba_home_ab_1 → sba_here_there`

#### Scenario: 存储不可用

- **WHEN** 浏览器禁止写入本地存储，接口返回 `["sba_here_there", "sba_fps_hud"]`
- **THEN** banner 正常展示其中 1 条，首页其它区块照常渲染，控制台没有未捕获的错误

#### Scenario: 兜底时不动分组

- **WHEN** 浏览器中保存了 `sba_home_ab_1 → sba_fps_hud`，`GET /ads` 超时
- **THEN** banner 展示列表第 1 条，分组记录仍为 `sba_home_ab_1 → sba_fps_hud`

### Requirement: 非 classic 版式的公共要求

`hereThere`、`fpsHud`、`billCut` 三种版式 MUST 满足以下要求：

- 左上角 MUST 显示角标，内容为 Splashtop 图标加文字 "From Splashtop"，MUST NOT 显示 "Sponsored" 字样的角标。
- 标题、副标题（若有）和 CTA MUST 为可被读屏软件读出的文字，MUST NOT 只画在图片里。
- 视口宽度大于 900px 时，banner MUST 与占位同高，使占位替换为 banner 时下方内容不发生位移。
- 版式中的动画 MUST 只用于装饰。系统开启"减少动画"偏好时，MUST NOT 播放动画，MUST 直接显示动画结束后的画面。
- MUST 同样满足「banner 的出站链接与点击上报」：整个 banner 可点击，且 banner 内只有 CTA 一个链接。
- 不提供深色主题配色：站点处于深色主题时，MUST 使用与浅色主题相同的配色。

#### Scenario: 角标替换 Sponsored

- **WHEN** 访客看到 `fpsHud` 版式的广告
- **THEN** banner 左上角显示 Splashtop 图标和 "From Splashtop"，页面上不出现 "Sponsored" 字样的角标

#### Scenario: 减少动画时显示最终画面

- **WHEN** 访客的系统开启了"减少动画"，banner 为 `billCut` 版式
- **THEN** banner 直接显示剪掉一半的账单和印章，没有剪刀移动或印章落下的过程

#### Scenario: 新版式不造成位移

- **WHEN** 访客在宽度 1440px 的视口中打开首页，占位被 `hereThere` 版式的广告替换
- **THEN** Top Categories 板块的纵向位置在替换前后不变

#### Scenario: 深色主题配色不变

- **WHEN** 站点处于深色主题，banner 为 `hereThere` 版式
- **THEN** banner 的配色与浅色主题下相同

### Requirement: hereThere 版式

`hereThere` 版式 MUST 用一条斜线把 banner 分成夜晚与白天两部分：文字区所在的一侧为夜晚，另一侧为白天。文字区 MUST 按标题中的换行分行展示标题，最后一行以醒目颜色作为强调句，随后是 CTA。配图 MUST 在夜晚一侧放一台笔记本，标注"你所在的位置"的城市名与当地时间（Tokyo 23:40）；在白天一侧放一台显示器，标注"电脑所在的位置"的城市名与当地时间（Austin 08:40）；两台设备之间 MUST 有一条虚线弧，弧上有一个光点从笔记本移向显示器。

#### Scenario: 展示两地与时间

- **WHEN** 展示的广告"你所在的位置"为 Tokyo 23:40，"电脑所在的位置"为 Austin 08:40
- **THEN** 夜晚一侧的笔记本旁显示 "Tokyo" 与 "23:40"，白天一侧的显示器旁显示 "Austin" 与 "08:40"

#### Scenario: 强调句醒目显示

- **WHEN** 展示的 `hereThere` 广告标题为三行："You're in Tokyo." / "Your PC's in Austin." / "Close enough."
- **THEN** 三行各占一行，"Close enough." 显示在最后，颜色与前两行不同

### Requirement: fpsHud 版式

`fpsHud` 版式 MUST 使用深色背景。文字区 MUST 依次展示标题、副标题和 CTA。配图 MUST 是一块远程桌面画面，画面左上角叠加类似游戏帧数计数器的标签，显示帧数（动画时可在 59 与 60 之间跳动，静止时为 60）以及分辨率和色彩信息；画面旁 MUST 列出固定的三项参数：4K resolution、60fps up to、4:4:4 color；背景中 MUST 有一个大号描边数字 "60"。

#### Scenario: 展示帧数标签与参数

- **WHEN** 访客看到 `fpsHud` 版式的广告
- **THEN** 画面左上角显示以 "FPS" 开头的帧数标签，画面旁依次列出 "4K"、"60fps"、"4:4:4" 及各自的说明

#### Scenario: 减少动画时帧数固定

- **WHEN** 访客的系统开启了"减少动画"
- **THEN** 帧数标签固定显示 "60"，画面中的鼠标指针不移动

### Requirement: billCut 版式

`billCut` 版式 MUST 使用品牌蓝背景。文字区 MUST 依次展示标题（按换行分行，最后一行为醒目颜色的强调句）、副标题、CTA，商标声明（若有）显示在 banner 左下角。配图 MUST 是一张总价写作 "$$$$" 的账单：动画中剪刀沿账单中线从上到下剪开，右半张掉出画面，只剩写着 "$$" 的左半张，随后盖上一个写着 "Guaranteed 50% cheaper" 的印章。动画 MUST 只播放一次，总时长 MUST NOT 超过 3 秒，结束后停在最终画面。账单上 MUST NOT 出现任何具体金额，配图中 MUST NOT 出现任何竞品的 Logo。

#### Scenario: 动画结束后停在最终画面

- **WHEN** 访客打开首页并看到 `billCut` 版式的广告，等待 3 秒
- **THEN** banner 显示写着 "$$" 的半张账单和印章，此后画面不再变化

#### Scenario: 账单不出现具体金额

- **WHEN** 检查 `billCut` 版式的配图
- **THEN** 账单上只有 "$$$$"、"$$" 和占位条，没有任何数字金额，也没有竞品 Logo
