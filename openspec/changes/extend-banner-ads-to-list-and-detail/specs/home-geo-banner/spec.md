## MODIFIED Requirements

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

## ADDED Requirements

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
