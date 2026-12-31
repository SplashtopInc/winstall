# gtm-event-tracking Specification

## Purpose

在用户同意分析之后，把搜索、软件安装、Pack 安装、分享、广告点击、广告曝光（首页、Apps 列表页、App 详情页）、点赞和安装包构建记成稳定的 GTM 事件。分享和点赞各用同一条事件区分软件和 Pack。
## Requirements
### Requirement: 未取得分析同意时不推送

站点 MUST 只在用户已经同意分析时，向 `dataLayer` 推送本规格中的事件。同意尚未选择、分析被拒绝，或同意之后又被撤回，都视为未同意。未同意时，站点 MUST NOT 推送 `ws_page_loaded`、`ws_search`、`ws_app_install`、`ws_pack_install`、`ws_share`、`ws_ad_click`、`ws_ad_impression`、`ws_like` 或 `ws_installer_build`。用户事后同意时，站点 MUST NOT 补推同意之前已经发生的动作。推送失败或 `dataLayer` 不可用时，对应动作 MUST 照常完成。

#### Scenario: 未同意时复制命令不推送

- **WHEN** 用户尚未同意分析，并在软件详情成功复制安装命令
- **THEN** 命令仍复制成功，且 `dataLayer` 不出现 `ws_app_install`

#### Scenario: 撤回同意后不再推送

- **WHEN** 用户曾同意分析，随后撤回，再成功复制一个公开 Pack 的链接
- **THEN** `dataLayer` 不出现 `ws_share`

#### Scenario: 未同意时点赞不推送

- **WHEN** 用户尚未同意分析，并成功点赞一个软件
- **THEN** 点赞仍然成功，且 `dataLayer` 不出现 `ws_like`

#### Scenario: 未同意时下载安装包不推送

- **WHEN** 用户尚未同意分析，并在软件详情下载安装包
- **THEN** 安装包仍照常下载，且 `dataLayer` 不出现 `ws_installer_build`

#### Scenario: 未同意时看到广告不推送曝光

- **WHEN** 用户尚未同意分析，首页广告加载完成并显示
- **THEN** 广告照常显示，且 `dataLayer` 不出现 `ws_ad_impression`

### Requirement: 每条推送只携带该事件的字段

已同意时，每次推送 MUST 包含 `event` 和 `page_path`。`page_path` MUST 是当时的路径名，MUST NOT 包含查询串或 hash。该条记录 MUST NOT 保留上一次其它事件专有的字段。推送 MUST NOT 包含用户标识、邮箱、登录令牌、安装命令全文、脚本全文、Pack 标题或 Pack 描述。

#### Scenario: 复制命令之后再搜索

- **WHEN** 已同意的用户先产生一条 `ws_app_install`，再产生一条 `ws_search`
- **THEN** `ws_search` 那条记录包含 `search_term`，且不包含 `app_id`

### Requirement: 页面浏览沿用既有字段

已同意时，客户端完成一次路由后，站点 MUST 推送一条 `ws_page_loaded`。该条记录 MUST 包含 `page_location`、`page_path` 和 `page_title`。`page_location` MUST 是当时的完整地址，`page_title` MUST 是当时的文档标题。

#### Scenario: 同意后的路由推送页面浏览

- **WHEN** 已同意的用户从首页进入 `/apps`
- **THEN** `dataLayer` 出现一条 `ws_page_loaded`，其 `page_path` 为 `/apps`

#### Scenario: 未同意的路由不推送页面浏览

- **WHEN** 未同意的用户从首页进入 `/apps`
- **THEN** `dataLayer` 不出现 `ws_page_loaded`

### Requirement: 合格搜索推送 search

已同意的用户在全局搜索框提交一次新的搜索，并且该次提交打开新的 `/apps?q=` 结果时，站点 MUST 在第一页结束后推送一条 `ws_search`。按下回车且当前没有高亮的应用建议，或点击 “View all results”，都算提交。`search_term` MUST 是 trim 后的提交文本，超过 300 个字符时只保留前 300 个字符。第一页成功时 MUST 包含 `result_count`，零结果为 0。第一页失败时 MUST 包含 `search_term`，且 MUST NOT 包含 `result_count`。同一次提交只有一条。

查询为空、与当前结果地址相同、是 `publisher:` 或 `tags:` 时，MUST NOT 推送。输入建议、回车打开高亮应用、Load more、Add Apps 里的搜索、Pack 内搜索、刷新或直接打开已有的 `/apps?q=`，MUST NOT 推送。

#### Scenario: 搜索成功

- **WHEN** 已同意的用户在全局搜索框提交 `firefox`，当前不在该结果地址，并且第一页返回总数 12
- **THEN** `dataLayer` 出现一条 `ws_search`，`search_term` 为 `firefox`，`result_count` 为 12

#### Scenario: 搜索失败仍保留搜索词

- **WHEN** 已同意的用户提交一次新的合格搜索，第一页请求失败
- **THEN** `dataLayer` 出现一条 `ws_search`，包含 `search_term`，且没有 `result_count`

#### Scenario: 发布者查询不记

- **WHEN** 已同意的用户在全局搜索框提交 `publisher: VideoLAN`
- **THEN** `dataLayer` 不出现 `ws_search`

### Requirement: 软件安装推送 ws_app_install

已同意的用户在软件详情成功复制安装命令或下载安装包时，站点 MUST 推送一条 `ws_app_install`。`install_action` MUST 为 `copy` 或 `download`。`install_format` MUST 为 `command` 或 `installer`。`command_type` MUST 为 `install` 或 `upgrade`。`upgrade` 只允许出现在 `install_format` 为 `command` 的记录上。`app_count` MUST 为 1，并且 MUST 包含该软件的 `app_id`。记录 MUST NOT 包含 `pack_id`。`install_format` 为 `command` 时 MUST 包含 `has_version`：命令带有用户选定版本时为真，否则为假。`installer` MUST NOT 包含 `has_version`，且 `command_type` MUST 为 `install`，`install_action` MUST 为 `download`。

复制一行 winget 命令时，`install_format` MUST 为 `command`，`install_action` MUST 为 `copy`。生成页、Pack 安装界面、复制失败、安装包下载失败、复制分享链接、复制 Markdown 或复制说明页示例命令，MUST NOT 推送这条事件。

#### Scenario: 复制不带版本的安装命令

- **WHEN** 已同意的用户在软件详情的安装页签成功复制一条没有选定版本的安装命令
- **THEN** `dataLayer` 出现一条 `ws_app_install`，`install_action` 为 `copy`，`install_format` 为 `command`，`command_type` 为 `install`，`has_version` 为假，`app_count` 为 1，且带有该软件的 `app_id`，没有 `pack_id`

#### Scenario: 复制命令失败

- **WHEN** 已同意的用户点击复制安装命令，但命令没有写入剪贴板
- **THEN** `dataLayer` 不出现 `ws_app_install`

### Requirement: Pack 安装推送 ws_pack_install

已同意的用户在生成页或某个 Pack 的安装界面成功复制或下载安装内容时，站点 MUST 推送一条 `ws_pack_install`。`install_action` MUST 为 `copy` 或 `download`。`install_format` MUST 为 `installer`、`bat`、`ps1` 或 `json`。`command_type` MUST 为 `install`。`app_count` MUST 为这次包含的软件个数，且至少为 1。记录 MUST 包含非空的 `pack_id`，MUST NOT 包含 `app_id` 或 `has_version`。来自生成页时 `pack_id` MUST 为 `generate`。来自某个 Pack 时 `pack_id` MUST 为该 Pack 的标识。同一次「下载并复制」MUST 只推一条，且 `install_action` 为 `download`。复制失败、安装包下载失败、只打开安装界面或只显示脚本文本，MUST NOT 推送。

#### Scenario: 生成页下载批处理脚本

- **WHEN** 已同意的用户在生成脚本页为一组 6 个软件成功下载 `.bat`
- **THEN** `dataLayer` 出现一条 `ws_pack_install`，`install_format` 为 `bat`，`install_action` 为 `download`，`command_type` 为 `install`，`app_count` 为 6，`pack_id` 为 `generate`，且没有 `app_id`

#### Scenario: Pack 中复制 PowerShell

- **WHEN** 已同意的用户在某个 Pack 的安装界面成功复制 `.ps1`
- **THEN** `dataLayer` 出现一条 `ws_pack_install`，`install_format` 为 `ps1`，`install_action` 为 `copy`，`command_type` 为 `install`，`pack_id` 为该 Pack 的标识，且没有 `app_id`

### Requirement: 分享推送 ws_share

已同意的用户成功分享一个软件或一个公开 Pack 时，站点 MUST 推送一条 `ws_share`。`share_type` MUST 为 `app` 或 `pack`。软件 MUST 带 `app_id`，且 MUST NOT 带 `pack_id`。Pack MUST 带 `pack_id`，且 MUST NOT 带 `app_id`。`share_channel` MUST 为 `link`、`badge`、`x`、`facebook` 或 `linkedin`。复制链接或 Markdown 只有在写入剪贴板成功后才推送。打开 X、Facebook 或 LinkedIn 的分享窗口时推送对应渠道。只打开分享卡片、私有 Pack 上不能使用的分享、复制失败，MUST NOT 推送。

#### Scenario: 复制 Pack 链接

- **WHEN** 已同意的用户把一个公开 Pack 的链接成功写入剪贴板
- **THEN** `dataLayer` 出现一条 `ws_share`，`share_type` 为 `pack`，`share_channel` 为 `link`，`pack_id` 为该 Pack 的标识，且没有 `app_id`

#### Scenario: 复制软件链接

- **WHEN** 已同意的用户把一个软件的链接成功写入剪贴板
- **THEN** `dataLayer` 出现一条 `ws_share`，`share_type` 为 `app`，`share_channel` 为 `link`，`app_id` 为该软件的包标识，且没有 `pack_id`

#### Scenario: 只打开分享卡片

- **WHEN** 已同意的用户只打开分享卡片
- **THEN** `dataLayer` 不出现 `ws_share`

### Requirement: 点击广告推送 ws_ad_click

已同意的用户激活一条广告的出站链接时，站点 MUST 推送一条 `ws_ad_click`。`ad_id` MUST 为该广告的标识。`ad_placement` MUST 为 `home-carousel`、`apps-list` 或 `app-detail`。`ad_product` MUST 为该广告的产品标识；没有产品标识时使用 `ad_id`。每次激活只推一条。轮播的上一条或下一条、广告仅仅曝光，MUST NOT 推送。广告出站链接上已有的 `utm_source`、`utm_medium`、`utm_campaign`、`utm_content` MUST 保持不变。

#### Scenario: 点击首页轮播广告

- **WHEN** 已同意的用户激活首页轮播中一条广告的出站链接
- **THEN** `dataLayer` 出现一条 `ws_ad_click`，`ad_placement` 为 `home-carousel`，并带有该广告的 `ad_id` 和 `ad_product`

#### Scenario: 切换轮播

- **WHEN** 已同意的用户只按首页轮播的上一条或下一条
- **THEN** `dataLayer` 不出现 `ws_ad_click`

#### Scenario: 不再上报 pack-list

- **WHEN** 代码以 `ad_placement` 为 `pack-list` 调用广告点击上报
- **THEN** `dataLayer` 不出现 `ws_ad_click`

### Requirement: 点赞与取消点赞推送 ws_like

已同意的用户成功点赞或取消点赞一个软件或一个 Pack 时，站点 MUST 推送一条 `ws_like`。成功指服务端确认点赞状态已经改变。`like_action` MUST 为 `like` 或 `unlike`。`like_type` MUST 为 `app` 或 `pack`。软件 MUST 带 `app_id`，且 MUST NOT 带 `pack_id`。Pack MUST 带 `pack_id`，且 MUST NOT 带 `app_id`。`app_id` MUST 为该软件的包标识，`pack_id` MUST 为该 Pack 的标识。每次成功操作只推一条。

未登录用户点击点赞后先登录，登录完成后自动执行的点赞成功时，站点 MUST 推送 `like_action` 为 `like` 的记录。请求失败、服务端表示目标已经是点赞状态、只打开登录窗口、登录被取消，MUST NOT 推送。记录 MUST NOT 包含点赞计数。

#### Scenario: 点赞软件

- **WHEN** 已同意的用户在软件详情成功点赞该软件
- **THEN** `dataLayer` 出现一条 `ws_like`，`like_action` 为 `like`，`like_type` 为 `app`，`app_id` 为该软件的包标识，且没有 `pack_id`

#### Scenario: 取消点赞 Pack

- **WHEN** 已同意的用户在 Pack 详情成功取消点赞该 Pack
- **THEN** `dataLayer` 出现一条 `ws_like`，`like_action` 为 `unlike`，`like_type` 为 `pack`，`pack_id` 为该 Pack 的标识，且没有 `app_id`

#### Scenario: 登录后自动完成点赞

- **WHEN** 已同意的未登录用户点击软件的点赞，完成登录后页面自动完成点赞并成功
- **THEN** `dataLayer` 出现一条 `like_action` 为 `like` 的 `ws_like`

#### Scenario: 已点过赞时不推送

- **WHEN** 已同意的用户点赞一个软件，服务端表示该用户早已点赞
- **THEN** `dataLayer` 不出现 `ws_like`

#### Scenario: 请求失败不推送

- **WHEN** 已同意的用户取消点赞一个 Pack，请求失败
- **THEN** `dataLayer` 不出现 `ws_like`

#### Scenario: 只打开登录窗口不推送

- **WHEN** 已同意的未登录用户点击点赞，随后关闭登录窗口而没有登录
- **THEN** `dataLayer` 不出现 `ws_like`

### Requirement: 安装包构建请求推送 ws_installer_build

已同意的用户触发安装包下载，并且站点收到该次请求的首个成功响应时，站点 MUST 推送一条 `ws_installer_build`。

`installer_cached` MUST 为布尔值：首个响应直接给出安装包下载地址时为真，首个响应给出轮询地址或直接回传安装包内容时为假。`app_count` MUST 为这次包含的软件个数，且至少为 1。来自软件详情时 MUST 带该软件的 `app_id`，且 MUST NOT 带 `pack_id`。来自生成页或某个 Pack 的安装界面时 MUST 带非空的 `pack_id`，且 MUST NOT 带 `app_id`，来自生成页时 `pack_id` MUST 为 `generate`。记录 MUST NOT 包含 `install_action`、`install_format`、`command_type` 或 `has_version`。

推送 MUST 在首个成功响应到达后立即发生，MUST NOT 等待轮询结束，也 MUST NOT 等待下载动作被触发。因此轮询超时、用户中途离开页面、浏览器下载失败，都 MUST NOT 影响这条已经推送的记录。首个响应失败或请求没有送达时，站点 MUST NOT 推送。每次触发只推一条。

`installer_cached` MUST NOT 出现在 `ws_app_install`、`ws_pack_install` 或本规格的其它事件上。

#### Scenario: 命中已有产物秒下

- **WHEN** 已同意的用户在软件详情下载安装包，首个响应直接给出下载地址
- **THEN** `dataLayer` 出现一条 `ws_installer_build`，`installer_cached` 为真，`app_count` 为 1，带有该软件的 `app_id`，且没有 `pack_id`

#### Scenario: 未命中需要构建

- **WHEN** 已同意的用户在生成页为一组 6 个软件下载安装包，首个响应给出轮询地址
- **THEN** `dataLayer` 出现一条 `ws_installer_build`，`installer_cached` 为假，`app_count` 为 6，`pack_id` 为 `generate`，且没有 `app_id`

#### Scenario: 轮询超时不撤回已推送的记录

- **WHEN** 已同意的用户在某个 Pack 的安装界面下载安装包，首个响应给出轮询地址，随后轮询超时
- **THEN** `dataLayer` 中那条 `installer_cached` 为假的 `ws_installer_build` 仍然保留，且 `dataLayer` 不出现 `ws_pack_install`

#### Scenario: 首个响应失败不推送

- **WHEN** 已同意的用户在软件详情下载安装包，首个响应返回错误
- **THEN** `dataLayer` 不出现 `ws_installer_build`

#### Scenario: 安装包事件不污染后续事件

- **WHEN** 已同意的用户先产生一条 `ws_installer_build`，再产生一条 `ws_search`
- **THEN** `ws_search` 那条记录包含 `search_term`，且不包含 `installer_cached`

### Requirement: 首页广告曝光推送 ws_ad_impression

已同意的用户进入首页、首页广告位确定了要展示的广告并渲染出来时，站点 MUST 推送一条 `ws_ad_impression`。只要广告被加载渲染就算一次曝光，不要求广告出现在视口内，也不要求页面处于前台或停留一定时长。

- 记录 MUST 带 `ad_id`（该广告的标识）、`ad_placement`（固定为 `home-carousel`）和 `ad_product`（该广告的产品标识；没有产品标识时使用 `ad_id`），字段取值规则与 `ws_ad_click` 相同。
- 接口返回的广告、按本地缓存选出的广告和兜底展示的广告都算曝光。
- 每次挂载首页广告位 MUST 最多推送一次：广告渲染后，滚动、重渲染都 MUST NOT 再推。离开首页后再进入，算一次新的曝光。
- 首页广告在占位阶段（尚未确定展示哪条广告）MUST NOT 推送；广告列表为空、广告位不渲染时 MUST NOT 推送。
- Apps 列表页与 App 详情页的广告按「列表页与详情页广告曝光推送 ws_ad_impression」推送，本条只约束首页。
- 曝光 MUST NOT 推送 `ws_ad_click`；点击 MUST NOT 补推或重复推送 `ws_ad_impression`。

#### Scenario: 首页广告加载即曝光

- **WHEN** 已同意的用户打开首页，广告位确定展示 `sba_fps_hud` 并渲染出来
- **THEN** `dataLayer` 立即出现一条 `ws_ad_impression`，`ad_id` 为 `sba_fps_hud`，`ad_placement` 为 `home-carousel`，`ad_product` 为 `SBA`

#### Scenario: 占位阶段不推

- **WHEN** 已同意的用户打开首页，`GET /ads` 尚未返回，广告位只显示占位
- **THEN** `dataLayer` 不出现 `ws_ad_impression`；广告确定并渲染后才推送一条

#### Scenario: 不在视口或在后台也算曝光

- **WHEN** 已同意的用户在后台标签页打开首页，广告渲染完成后从未切回该标签页
- **THEN** `dataLayer` 仍出现一条 `ws_ad_impression`

#### Scenario: 同一次展示只推一次

- **WHEN** 已同意的用户在首页上下滚动多次，页面也发生了重渲染
- **THEN** `dataLayer` 中只出现一条 `ws_ad_impression`

#### Scenario: 再次进入首页算新的曝光

- **WHEN** 已同意的用户从首页进入 `/apps`，再回到首页
- **THEN** `dataLayer` 中共出现两条 `ad_placement` 为 `home-carousel` 的 `ws_ad_impression`

#### Scenario: 曝光后点击各推各的

- **WHEN** 已同意的用户在首页点击广告
- **THEN** `dataLayer` 中先有一条加载时推送的 `ws_ad_impression`，点击时再出现一条 `ws_ad_click`，二者的 `ad_id` 相同，`ad_placement` 都是 `home-carousel`

#### Scenario: 货架广告不推曝光

- **WHEN** 已同意的用户在 Apps 列表看到广告
- **THEN** 该广告推送的 `ws_ad_impression` 的 `ad_placement` 为 `apps-list`，`dataLayer` 中不会因此出现 `ad_placement` 为 `home-carousel` 的记录

### Requirement: 列表页与详情页广告曝光推送 ws_ad_impression

已同意的用户在 Apps 列表页（`/apps`、`/category`、`/category/<slug>`）或 App 详情页，广告位确定了要展示的广告并渲染出来时，站点 MUST 推送一条 `ws_ad_impression`。计算口径与首页相同：广告渲染即算曝光，不要求进入视口；接口返回的广告、按本地缓存选出的广告和兜底展示的广告都算。

- `ad_placement` MUST 在列表页为 `apps-list`，在详情页为 `app-detail`；`ad_id` 与 `ad_product` 的取值规则与 `ws_ad_click` 相同。
- 占位阶段、广告列表为空、广告位不渲染时 MUST NOT 推送。
- 每次页面访问 MUST 最多推送一次：在同一个列表页内切换分类、Load more、滚动或重渲染 MUST NOT 再推；进入另一个 App 的详情页算一次新的曝光。
- 预览（`?ad=`）展示的广告 MUST NOT 推送。

#### Scenario: 列表页广告曝光

- **WHEN** 已同意的用户打开 `/apps`，广告位确定展示 `sba_bill_cut` 并渲染出来
- **THEN** `dataLayer` 出现一条 `ws_ad_impression`，`ad_id` 为 `sba_bill_cut`，`ad_placement` 为 `apps-list`，`ad_product` 为 `SBA`

#### Scenario: 详情横条在首屏之外也算曝光

- **WHEN** 已同意的用户打开某个 App 详情页，没有滚动到底部的横条
- **THEN** 横条渲染后 `dataLayer` 出现一条 `ws_ad_impression`，`ad_placement` 为 `app-detail`

#### Scenario: 列表页占位阶段不推

- **WHEN** 已同意的用户打开 `/apps`，广告位还在占位阶段
- **THEN** `dataLayer` 不出现 `ad_placement` 为 `apps-list` 的 `ws_ad_impression`；广告渲染后才推送一条

#### Scenario: 切换分类不重复曝光

- **WHEN** 已同意的用户在 `/category/development` 看到广告后切换到 `/category/browsers`
- **THEN** `dataLayer` 中 `ad_placement` 为 `apps-list` 的 `ws_ad_impression` 仍只有一条
