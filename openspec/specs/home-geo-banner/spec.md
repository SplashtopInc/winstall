# home-geo-banner Specification

## Purpose
首页顶部按访客所在地区只展示一条广告。展示哪一条，由 `winstall-api` 的 `GET /ads` 返回的广告 id 决定；同一 A/B 实验的多条广告由前端按访客分组选择并保持不变。广告的文案、版式和链接由前端的 banner 专用广告列表提供，每条广告按各自的版式渲染。接口拿不到结果时，固定展示列表第 1 条。接口结果在本地缓存 5 分钟，并由首页、Apps 列表页与 App 详情页共用。
## Requirements
### Requirement: 首页 banner 使用独立的广告列表

首页 banner MUST 只从 banner 专用广告列表中取广告。该列表是站内唯一的广告列表，由首页 banner、Apps 列表页与 App 详情页三个广告位共用（后两者见 `list-detail-ads`）；站内 MUST NOT 再有其它来源的广告。列表 MUST 至少有 1 条广告，列表中各条的 `id` MUST 互不相同。列表顺序有意义：第 1 条是兜底广告。

每条广告 MUST 提供 `id`、`product`、标题、CTA 文案、目标链接、UTM 的 campaign，以及一个用于生成 `utm_content` 的编号，MAY 声明版式和所属 A/B 实验。各条广告的编号 MUST 互不相同。出站链接的 `utm_content` MUST 为 `<广告位前缀>-<编号>`，首页 banner 的前缀为 `home`。未声明版式的广告按 `classic` 版式展示。版式 MUST 为 `classic`、`hereThere`、`fpsHud`、`billCut` 之一。列表只提供各广告自己的文案与投放信息，其余内容如下：

- `classic`：MUST 提供副标题、配图（可以是动画 SVG 或静态图）、底色起止色；MAY 提供"减少动画"时使用的静态配图和商标声明。
- `hereThere`：无其它内容。
- `fpsHud`：MUST 提供副标题。
- `billCut`：MUST 提供副标题；MAY 提供商标声明。

`hereThere`、`fpsHud`、`billCut` 插画中的固定文字（城市名与时间、参数、印章文字）属于版式本身，MUST NOT 由广告列表提供；这些文字 MUST 与对应广告标题或副标题中的说法一致。标题中的换行为分行位置，`hereThere` 与 `billCut` 把多行标题的最后一行作为强调句。

列表第 1 条 MAY 属于某个 A/B 实验；兜底时仍固定展示第 1 条，不在该实验内分组（见「接口无可用结果时展示列表第 1 条」）。同属一个实验、用于只比较版式的广告，其标题、副标题、CTA 与商标声明在忽略换行与空白后 MUST 完全相同。

#### Scenario: 修改货架广告不影响 banner

- **WHEN** 旧的货架广告列表 `data/ads.json` 被删除
- **THEN** 首页 banner、Apps 列表页与 App 详情页的候选广告和兜底广告保持不变

#### Scenario: 三个广告位共用一份列表

- **WHEN** 运营从 banner 广告列表中删除了 `sba_fps_hud`
- **THEN** 首页 banner、Apps 列表页与 App 详情页都不再展示 `sba_fps_hud`

#### Scenario: 列表第 1 条即兜底广告

- **WHEN** banner 广告列表依次为 `ad_x`、`ad_y`，二者都不属于任何实验
- **THEN** 兜底广告为 `ad_x`

#### Scenario: 未声明版式的广告按 classic 展示

- **WHEN** 展示的广告没有声明版式
- **THEN** banner 按 `classic` 版式展示该广告

#### Scenario: 列表第 1 条属于实验

- **WHEN** banner 广告列表依次为 `sba_here_there`、`sba_fps_hud`、`sba_anydesk_alt`、`sba_bill_cut`，第 1 条属于实验 `sba_home_ab_1`
- **THEN** 兜底广告固定为 `sba_here_there`，不按 `sba_home_ab_1` 的分组改选 `sba_fps_hud`

#### Scenario: 只比较版式的两组文案一致

- **WHEN** `sba_anydesk_alt`（`classic`）与 `sba_bill_cut`（`billCut`）同属实验 `sba_home_ab_2`
- **THEN** 两条的标题、副标题、CTA 与商标声明在忽略换行与空白后完全相同

#### Scenario: 插画文字与标题一致

- **WHEN** `sba_bill_cut` 的印章写着 "50%"，`sba_here_there` 的插画标注 Tokyo 与 Austin
- **THEN** `sba_bill_cut` 的标题包含 "50%"，`sba_here_there` 的标题包含 "Tokyo" 与 "Austin"

#### Scenario: 首页 utm_content 不变

- **WHEN** 已同意的用户点击首页 banner 中编号为 3 的 `sba_anydesk_alt`
- **THEN** 出站链接的 `utm_content` 为 `home-3`

### Requirement: 按接口返回的 id 选择广告

首页在浏览器中加载后 MUST 按「接口结果在本地缓存 5 分钟」取得 `adIds`：缓存有效时直接使用缓存，否则请求 `GET /ads?placement=home`。每次进入首页都 MUST 重新确定广告。系统 MUST 按响应中 `adIds` 的顺序，找到第一个在 banner 广告列表中存在、且版式为前端认识的值的 id。`adIds` 中本地列表没有的 id，以及版式不被认识的 id，MUST 被跳过，且不导致报错。

- 若找到的广告不属于任何 A/B 实验，banner MUST 展示该条广告。
- 若找到的广告属于某个 A/B 实验，系统 MUST 把 `adIds` 中所有本地存在、版式可识别、且属于同一实验的广告作为该实验的候选，再按「同一实验内的分组保持不变」选出 1 条展示。

除 A/B 实验的分组记录和接口结果缓存外，系统 MUST NOT 沿用之前页面或会话保存的选择结果。缓存中的 `adIds` 与接口刚返回的 `adIds` 按同样的规则选择广告。

#### Scenario: 命中多个 id 时取第一个

- **WHEN** 本地列表中有两条都不属于任何实验的广告 `ad_x` 与 `ad_y`，接口返回 `{"adIds": ["ad_y", "ad_x"], "placement": "home"}`
- **THEN** banner 展示 `ad_y`

#### Scenario: 跳过本地没有的 id

- **WHEN** 本地列表中有一条不属于任何实验的广告 `ad_x`，接口返回 `adIds` 为 `["unknown_ad", "ad_x"]`，且 `unknown_ad` 不在本地列表中
- **THEN** banner 展示 `ad_x`

#### Scenario: 不同地区使用不同实验

- **WHEN** 后端为 groupA 地区返回 `adIds` 为 `["sba_anydesk_alt", "sba_bill_cut"]`，两条都属于实验 `sba_home_ab_2`，版式分别为 `classic` 和 `billCut`
- **THEN** banner 按 `sba_home_ab_2` 的分组展示其中 1 条，并以该条自己的版式渲染；`sba_home_ab_1` 的分组记录不受影响

#### Scenario: 命中实验广告时在候选中分组

- **WHEN** 接口返回 `adIds` 为 `["sba_here_there", "sba_fps_hud"]`，两条都属于实验 `sba_home_ab_1`
- **THEN** banner 只展示这两条中的 1 条，由「同一实验内的分组保持不变」决定是哪一条，而不是固定展示第一个

### Requirement: 接口无可用结果时展示列表第 1 条

出现下列任一情况时，banner MUST 兜底：

- 接口返回的 `adIds` 为空数组；
- 请求失败、返回非 2xx 状态，或响应不是包含 `adIds` 数组的 JSON；
- 请求超过设定的超时时长仍未返回；
- 未配置 API 地址，因而没有发出请求；
- `adIds` 中的 id 都不在本地列表中。

兜底时 banner MUST 展示 banner 广告列表的第 1 条，不论它是否属于某个 A/B 实验，也不论浏览器中保存了什么分组；兜底 MUST NOT 读取或改写分组记录。兜底时 MUST NOT 再按产品随机抽取广告，也 MUST NOT 让首页其它区块报错或变空。

兜底展示的广告与接口返回的广告一样推送曝光；因此分到实验另一组的访客在接口失败时会看到第 1 条，这部分曝光会计入第 1 条。

#### Scenario: 未配置地区返回空清单

- **WHEN** 访客所在国家未被后端任何分组覆盖、后端也没有配置 `default` 分组，接口返回 `{"adIds": [], "placement": "home"}`
- **THEN** banner 展示列表第 1 条

#### Scenario: 接口超时

- **WHEN** `GET /ads` 在超时时长内没有返回
- **THEN** banner 展示列表第 1 条；之后接口即使返回结果，banner 也 MUST NOT 换成其它广告

#### Scenario: 接口出错不影响首页其它区块

- **WHEN** `GET /ads` 返回 HTTP 500
- **THEN** banner 展示列表第 1 条，Top Categories、Trending Apps、Featured Packs 照常渲染

### Requirement: 等待接口结果时显示占位

在确定要展示哪条广告之前，banner 区域 MUST 显示占位，且占位高度 MUST 与 banner 在同一视口宽度下的高度一致，使 banner 出现时下方内容不发生位移。确定之前 MUST NOT 展示任何广告。广告一旦展示，在本次页面访问中 MUST NOT 换成另一条。读屏软件 MUST NOT 把占位当作广告内容读出。

#### Scenario: 先显示占位再显示命中广告

- **WHEN** 访客打开首页，`GET /ads` 在 800ms 后返回 `adIds` 为 `["sra_dm_dev_b1"]`
- **THEN** 前 800ms 内 banner 区域只有占位，随后直接显示 `sra_dm_dev_b1`，期间不出现列表第 1 条

#### Scenario: banner 出现时下方内容不位移

- **WHEN** 访客在宽度 1440px 的视口中打开首页，占位被广告替换
- **THEN** Top Categories 板块的纵向位置在替换前后不变

### Requirement: banner 展示单条广告的内容与布局

banner MUST 一次只展示 1 条广告，MUST NOT 提供上一张、下一张、页码或自动轮播。banner MUST 按该条广告的版式展示。

`classic` 版式：banner 背景 MUST 为从该条起始色到结束色的渐变，MUST NOT 再显示额外的背景装饰图。文字区 MUST 从上到下依次展示：标题、副标题、CTA 按钮、商标声明（若有）。没有商标声明的广告，MUST NOT 为它留出空白。标题上方 MUST NOT 再显示 eyebrow 文字，"From Splashtop" 只由左上角角标表达。`classic` 版式左上角 MUST 同样显示 Splashtop 图标加 "From Splashtop" 的角标，配色适配浅色背景，且角标 MUST NOT 遮挡配图或文字。

所有版式在视口宽度大于 900px 时，文字区 MUST 在左、配图在右，二者垂直居中；视口宽度不大于 900px 时，配图 MUST 在文字区上方并水平居中。配图 MUST 作为装饰内容，对读屏软件隐藏。

`classic` 版式在系统开启"减少动画"偏好时，若该条广告提供了静态配图，MUST 展示静态配图而不是动画配图；没有提供静态配图时 MUST 展示动画配图。

#### Scenario: 带 eyebrow 的广告

- **WHEN** 某条 `classic` 广告的数据里仍带有 eyebrow 文案（例如 "From Splashtop"）
- **THEN** banner 不在标题上方显示这段文字，"From Splashtop" 只出现在左上角角标；广告列表的校验也会把这类字段视为错误

#### Scenario: 不带商标声明的 classic 广告

- **WHEN** 展示的 `classic` 广告没有商标声明
- **THEN** 标题上方没有 eyebrow 文字，CTA 下方不出现商标声明，也不留空白；"From Splashtop" 只出现在左上角角标

#### Scenario: 带商标声明的广告

- **WHEN** 展示的 `classic` 广告商标声明为 "AnyDesk is a trademark of its respective owner."
- **THEN** 该文字显示在 CTA 按钮下方

#### Scenario: 减少动画时显示静态配图

- **WHEN** 访客的系统开启了"减少动画"，展示的 `classic` 广告同时提供了动画配图和静态配图
- **THEN** banner 只显示静态配图

#### Scenario: classic 版式也显示角标

- **WHEN** 访客看到 `classic` 版式的 `sba_anydesk_alt`
- **THEN** banner 左上角显示 Splashtop 图标和 "From Splashtop"，在宽屏和 375px 窄屏下都不遮挡配图与文字

#### Scenario: 窄屏配图在上

- **WHEN** 访客在宽度 375px 的视口中查看任一版式的 banner
- **THEN** 配图位于文字区上方，标题、副标题（若有）和 CTA 依次排在配图下方

### Requirement: banner 的出站链接与点击上报

整个 banner MUST 可点击：在 banner 任意位置（包括文字、配图、CTA 和空白处）点击，效果 MUST 与点击 CTA 相同。鼠标悬停在 banner 任意位置时，指针 MUST 显示为可点击。只有当鼠标位于 CTA 按钮本身之上，或 CTA 获得键盘焦点时，CTA MUST 呈现悬停样式；鼠标位于 banner 其它位置时，CTA MUST NOT 呈现悬停样式。banner 内 MUST 只有一个链接，即 CTA，读屏软件和键盘 Tab 只会遇到这一个链接。

CTA MUST 在新标签页打开该条广告的目标链接，链接 MUST 带 `rel="sponsored noopener"`。链接 MUST 带 `utm_source=winstall.app`、`utm_medium=referral`，以及该条广告各自的 `utm_campaign` 与 `utm_content`。已同意的用户点击 banner 时，站点 MUST 推送且只推送一条 `ws_ad_click`，其中 `ad_placement` 为 `home-carousel`，`ad_id` 为该条广告的 `id`，`ad_product` 为该条广告的 `product`。仅展示广告 MUST NOT 推送 `ws_ad_click`。

#### Scenario: 点击 banner CTA

- **WHEN** 已同意的用户点击 `sba_bill_cut` 的 CTA
- **THEN** 新标签页打开带 `utm_source=winstall.app` 与 `utm_medium=referral` 的目标链接，`dataLayer` 出现一条 `ws_ad_click`，`ad_placement` 为 `home-carousel`，`ad_id` 为 `sba_bill_cut`

#### Scenario: 点击 banner 的标题或配图

- **WHEN** 已同意的用户点击 `sba_bill_cut` 的标题或配图
- **THEN** 新标签页打开与 CTA 相同的目标链接，`dataLayer` 出现且只出现一条 `ws_ad_click`，`ad_id` 为 `sba_bill_cut`

#### Scenario: 键盘只经过一个链接

- **WHEN** 键盘用户用 Tab 键经过 banner
- **THEN** 焦点只在 CTA 上停留一次

#### Scenario: 只看不点不上报

- **WHEN** 已同意的用户看到 banner 但没有点击
- **THEN** `dataLayer` 不出现 `ws_ad_click`

#### Scenario: 只有指向按钮时按钮才呈现悬停样式

- **WHEN** 鼠标停在 banner 的标题、配图或空白处
- **THEN** 指针显示为可点击，CTA 保持常态样式；鼠标移到 CTA 按钮上时，CTA 才呈现悬停样式

### Requirement: 同一实验内的分组保持不变

当 banner 需要在某个 A/B 实验的候选中选择时：

- 若浏览器中保存了该实验的分组，且保存的广告 id 在本次候选中，banner MUST 展示该条广告。
- 否则系统 MUST 从本次候选中等概率随机选 1 条展示，并把"实验名 → 广告 id"保存在浏览器中，覆盖该实验原先的记录。
- 分组记录 MUST 只包含实验名和广告 id，MUST NOT 包含任何能识别访客的信息。不同实验的记录 MUST 互不影响。
- 分组记录 MUST 由首页 banner、Apps 列表页与 App 详情页三个广告位共用：任一广告位写入的分组，其它广告位读取时按同样规则生效。
- 浏览器存储不可用（例如被禁用或写入失败）时，banner MUST 仍按本次随机结果展示，且 MUST NOT 报错；此时下次进入首页可能分到另一组。
- 兜底时（见「接口无可用结果时展示列表第 1 条」）不在实验候选中选择：系统固定展示列表第 1 条，MUST NOT 读取或改写任何分组记录。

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

#### Scenario: 兜底时沿用分组

- **WHEN** 列表第 1 条 `sba_here_there` 属于实验 `sba_home_ab_1`，浏览器中保存了 `sba_home_ab_1 → sba_fps_hud`，`GET /ads` 超时
- **THEN** banner 展示 `sba_here_there`，分组记录仍为 `sba_home_ab_1 → sba_fps_hud`；下次接口正常返回时访客仍看到 `sba_fps_hud`

#### Scenario: 兜底时首次分组

- **WHEN** 列表第 1 条 `sba_here_there` 属于实验 `sba_home_ab_1`，浏览器中没有该实验的记录，`GET /ads` 返回 HTTP 500
- **THEN** banner 展示 `sba_here_there`，不保存任何分组记录；下次接口正常返回时再随机分组

#### Scenario: 列表页写入的分组在首页生效

- **WHEN** 访客先在 `/apps` 被分到 `sba_home_ab_1 → sba_here_there`，随后进入首页，接口返回 `["sba_here_there", "sba_fps_hud"]`
- **THEN** 首页 banner 展示 `sba_here_there`，分组记录不变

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

### Requirement: 接口结果在本地缓存 5 分钟

首页 banner、Apps 列表页与 App 详情页 MUST 在浏览器本地共用一份 `GET /ads` 结果缓存。这条规则的前提是：后端对三个广告位（`home`、`apps-list`、`app-detail`）返回相同的 `adIds`（目前后端各分组只配置了 `default` 清单，满足这一前提）。各页面缺少有效缓存时，仍 MUST 带上自己的 `placement` 请求接口，返回的结果供三个广告位共用。

- 只有成功的结果 MUST 写入缓存：HTTP 2xx，且响应是包含 `adIds` 数组的 JSON（`adIds` 为空数组也算成功）。写入时 MUST 覆盖原先的缓存，并记录写入时间和发出请求的广告位。
- 请求失败、返回非 2xx、响应格式不对时 MUST NOT 写入缓存。请求超过超时时长后才返回的成功结果 MUST 写入缓存，但 MUST NOT 改变本次已展示的广告。
- 进入任一广告位所在的页面时，若缓存写入时间距当前不超过 5 分钟，系统 MUST 直接用缓存的 `adIds` 选择广告，MUST NOT 请求 `GET /ads`，不论缓存是哪个广告位写入的；否则 MUST 请求接口。
- 缓存 MUST 只包含 `adIds`、写入时间和发出请求的广告位，MUST NOT 包含任何能识别访客的信息。
- 浏览器存储不可用、缓存内容无法解析，或写入时间晚于当前时间时，系统 MUST 视为没有缓存并照常请求接口，MUST NOT 报错。

#### Scenario: 5 分钟内再次进入不请求

- **WHEN** 访客打开首页，`GET /ads?placement=home` 成功返回 `["sba_here_there", "sba_fps_hud"]`；2 分钟后访客再次进入首页
- **THEN** 第二次进入时不发出 `GET /ads` 请求，banner 按缓存的 `adIds` 和分组记录展示同一条广告

#### Scenario: 超过 5 分钟重新请求

- **WHEN** 缓存写入于 6 分钟前，访客进入首页
- **THEN** 浏览器请求 `GET /ads?placement=home`，成功后用新结果覆盖缓存

#### Scenario: 失败结果不缓存

- **WHEN** 访客打开首页，`GET /ads?placement=home` 返回 HTTP 500，banner 按兜底规则展示；1 分钟后访客再次进入首页
- **THEN** 第二次进入时仍然请求 `GET /ads?placement=home`

#### Scenario: 各广告位共用缓存

- **WHEN** 访客 1 分钟前在首页通过 `GET /ads?placement=home` 写入了缓存，随后打开 `/apps`，再打开某个 App 详情页
- **THEN** 列表页和详情页都不请求 `GET /ads`，都按缓存的 `adIds` 和分组记录选择广告

#### Scenario: 由列表页写入的缓存供首页使用

- **WHEN** 访客先打开 `/apps`，`GET /ads?placement=apps-list` 成功返回；3 分钟后进入首页
- **THEN** 首页不请求 `GET /ads`，按 `/apps` 写入的缓存选择广告

#### Scenario: 存储不可用时照常请求

- **WHEN** 浏览器禁止访问本地存储，访客连续两次进入首页
- **THEN** 两次都请求 `GET /ads?placement=home`，banner 正常展示，控制台没有未捕获的错误
