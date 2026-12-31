# list-detail-ads Specification

## Purpose

Apps 列表页和 App 详情页展示与首页 banner 同一份广告列表中的广告：按各自广告位向后端取广告 id，与首页共用接口结果缓存和 A/B 分组，并以列表卡片和详情横条两种尺寸展示同一条广告。
## Requirements
### Requirement: 列表页与详情页按广告位请求广告

Apps 列表页（`/apps`、`/category`、`/category/<slug>`）与 App 详情页（`/apps/:id`）的广告 MUST 只从 banner 广告列表中选取，与首页 banner 使用同一份列表。列表页使用 `placement=apps-list`，详情页使用 `placement=app-detail`，系统 MUST 按 `home-geo-banner` 的「接口结果在本地缓存 5 分钟」取得 `adIds`：三个广告位共用的缓存有效时直接使用，否则在浏览器中带上本页的 `placement` 请求 `GET /ads`。选择规则 MUST 与首页 banner 相同：按 `adIds` 顺序取第一个本地存在且版式可识别的 id，跳过其它 id，命中实验时在该实验的候选中按分组选择；超时时长与兜底规则也 MUST 与首页相同：接口无可用结果时固定展示 banner 广告列表第 1 条，不在该条所属实验内分组，MUST NOT 读写分组记录。接口失败、超时或无命中时 MUST NOT 让页面其它内容报错或变空。

每次进入列表页、每次进入一个 App 的详情页（包括在站内从一个 App 跳到另一个 App）都 MUST 按上述缓存规则重新确定广告。广告一旦展示，在本次页面访问中 MUST NOT 换成另一条：在同一个列表页内切换分类、Load more 或重新渲染 MUST NOT 重新确定广告，也 MUST NOT 请求接口。

#### Scenario: 列表页按自己的广告位请求

- **WHEN** 访客打开 `/apps`，本地没有有效缓存
- **THEN** 浏览器请求 `GET /ads?placement=apps-list`，按返回的 `adIds` 选出 1 条广告，并把结果写入缓存

#### Scenario: 详情页按自己的广告位请求

- **WHEN** 访客打开 `/apps/Microsoft.VisualStudioCode`，本地没有有效缓存
- **THEN** 浏览器请求 `GET /ads?placement=app-detail`，并按返回的 `adIds` 选出 1 条广告

#### Scenario: 5 分钟内跳到另一个 App 使用缓存

- **WHEN** 访客打开 `/apps/Microsoft.VisualStudioCode` 时请求成功，1 分钟后点击 Related apps 中的另一个 App
- **THEN** 新详情页不请求 `GET /ads`，按缓存的 `adIds` 和分组记录重新确定广告，并重新推送一次曝光

#### Scenario: 缓存过期后跳到另一个 App 重新请求

- **WHEN** 缓存写入于 6 分钟前，访客点击 Related apps 中的另一个 App
- **THEN** 新详情页请求 `GET /ads?placement=app-detail`

#### Scenario: 切换分类不更换广告

- **WHEN** 访客在 `/category/development` 已看到广告 `sba_fps_hud`，随后切换到 `/category/browsers`
- **THEN** 不发出新的 `GET /ads` 请求，新列表第 1 个应用之后仍是 `sba_fps_hud`

#### Scenario: 接口出错时兜底

- **WHEN** 访客打开 `/apps`，`GET /ads?placement=apps-list` 返回 HTTP 500
- **THEN** 广告位按首页相同的兜底规则展示广告列表第 1 条，应用列表照常渲染

### Requirement: 各广告位共用 A/B 分组

列表页、详情页与首页 banner MUST 读写同一份 A/B 分组记录。访客在任一广告位被分到某个实验的某条广告后，在其它广告位遇到同一实验的候选时，只要该条广告在候选中，MUST 展示同一条。分组记录的内容、存储不可用时的处理与首页 banner 的规则相同。

#### Scenario: 首页分组带到列表页

- **WHEN** 访客在首页被分到 `sba_home_ab_2 → sba_bill_cut`，随后打开 `/apps`，接口返回 `["sba_anydesk_alt", "sba_bill_cut"]`
- **THEN** 列表页展示 `sba_bill_cut` 的列表卡片，分组记录不变

#### Scenario: 先进入详情页也会分组

- **WHEN** 浏览器中没有 `sba_home_ab_1` 的记录，访客先打开某个 App 的详情页，接口返回 `["sba_here_there", "sba_fps_hud"]`
- **THEN** 详情页等概率展示其中 1 条并保存该实验的分组；之后进入首页时，首页展示同一条

### Requirement: Apps 目录列表只在第一个应用后放一条广告

`/apps` 在没有搜索词、正在展示应用网格时，系统 MUST 在第 1 个应用卡片之后插入恰好一格广告，MUST NOT 在其它位置再插入，Load more 追加应用时 MUST NOT 再插入。广告 MUST 只占网格的一格。有搜索词时（包括 `publisher:`、`tags:` 等带前缀的查询）MUST NOT 插入广告。骨架、空列表与空搜索结果 MUST NOT 插入广告。banner 广告列表为空时 MUST NOT 为广告保留格子。

#### Scenario: 目录第一个应用后一格广告

- **WHEN** 访客打开没有搜索词的 `/apps`，应用网格已展示
- **THEN** 第 1 个应用卡片之后有一格广告，网格其它位置没有广告

#### Scenario: 有搜索词时不放广告

- **WHEN** 访客打开 `/apps?q=publisher%3A+Microsoft+Corporation`
- **THEN** 结果网格中没有广告格

### Requirement: 详情页的广告位置

App 详情页 MUST 在页面主体底部、来源说明之后、"More by …" 与 Related apps 之前展示 1 条详情横条广告。App 不存在（404）或加载出错的页面 MUST NOT 展示广告。

#### Scenario: 横条位于来源说明之后

- **WHEN** 访客打开一个存在的 App 详情页并滚动到底部
- **THEN** 广告横条出现在来源说明下方、"More by" 板块上方

### Requirement: 确定广告前显示占位

列表页与详情页在确定要展示哪条广告之前 MUST 显示占位，确定之前 MUST NOT 展示任何广告，读屏软件 MUST NOT 把占位当作广告内容读出。

- 列表页：占位 MUST 占据广告所在的那一格，高度与同一行的 App 卡片一致，使广告出现时网格其它卡片的位置不变。
- 详情页：占位高度 MUST 与横条在同一容器宽度下的高度一致，使横条出现时下方 "More by" 板块的纵向位置不变。

#### Scenario: 列表页先占格再显示广告

- **WHEN** 访客打开 `/apps`，应用列表先于 `GET /ads` 返回
- **THEN** 第 1 个应用之后先出现一格占位，`GET /ads` 返回后该格换成广告，第 2 个应用卡片的位置不变

#### Scenario: 详情横条出现时下方不位移

- **WHEN** 访客在宽度 1440px 的视口中打开某个 App 详情页，占位被横条替换
- **THEN** "More by" 板块的纵向位置在替换前后不变

### Requirement: 列表卡片的内容与布局

列表页的广告 MUST 以列表卡片展示该条广告：只占网格一格，高度与同一行的 App 卡片一致；在宽度 300px 到 460px 的格子中，文字与插画 MUST NOT 互相遮挡。卡片 MUST 与首页 banner 中同一条广告使用相同的底色和插画母题。

- 左上角 MUST 显示 Splashtop 图标加 "From Splashtop" 角标。
- 文字区在左，从上到下依次为标题和 CTA，CTA 贴卡片底部。标题按换行分行；`hereThere` 与 `billCut` 的多行标题，最后一行使用强调色。
- 卡片 MUST NOT 显示副标题。`fpsHud` 在标题下方显示一行参数 "4K · 60fps · 4:4:4"。
- 有商标声明的广告 MUST 在卡片左下角显示商标声明。
- 插画在右侧，作为装饰对读屏软件隐藏：
  - `hereThere`：夜晚与白天的斜向分割，带 Tokyo 23:40 与 Austin 08:40 两个标签和一台显示器；
  - `fpsHud`：背景大号描边 "60"，加一块带 "FPS" 帧数标签的远程桌面画面；
  - `billCut`：写着 "$$" 的半张账单，加一个写着 "Guaranteed 50% cheaper" 的印章；
  - `classic`：该条广告自己的配图。
- 卡片插画中的固定文字 MUST 与该条广告标题或副标题中的说法一致；账单上 MUST NOT 出现具体金额或竞品 Logo。
- 站点处于深色或浅色主题时，卡片配色 MUST 相同。

#### Scenario: billCut 卡片

- **WHEN** 访客在宽度 1440px 的视口中看到 `sba_bill_cut` 的列表卡片
- **THEN** 卡片宽约 310px，与同一行 App 卡片同高；左侧依次为两行标题（"guaranteed." 为强调色）和 "Try it free"，右侧为 "$$" 半张账单和 50% 印章，左下角为商标声明，没有副标题

#### Scenario: fpsHud 卡片显示参数行

- **WHEN** 访客看到 `sba_fps_hud` 的列表卡片
- **THEN** 标题下方显示 "4K · 60fps · 4:4:4"，不显示 "Stream your computer…" 副标题

#### Scenario: 窄屏卡片

- **WHEN** 访客在宽度 375px 的视口中打开 `/apps`
- **THEN** 广告卡片与 App 卡片同宽，文字与插画互不遮挡

### Requirement: 详情横条的内容与布局

详情页的广告 MUST 以详情横条展示该条广告：占满详情页内容宽度，容器宽度大于 880px 时最小高度为 184px，MUST 与首页 banner 中同一条广告使用相同的底色、插画与配色。

- 左上角 MUST 显示 "From Splashtop" 角标。
- 容器宽度大于 880px 时：文字区在左，插画在右。标题的各行合成一段显示，`hereThere` 与 `billCut` 的最后一行仍使用强调色；随后依次为副标题（若有）和 CTA。商标声明（若有）显示在左下角。插画与首页 banner 相同，按横条高度等比缩小；插画中的标签与参数文字 MUST 保持可辨认，不小于 8px。
- 容器宽度不大于 880px 时：插画 MUST 在文字区上方并水平居中，标题按换行分行。
- 插画作为装饰对读屏软件隐藏。站点处于深色或浅色主题时，横条配色 MUST 相同。

#### Scenario: 宽屏横条

- **WHEN** 访客在宽度 1440px 的视口中看到 `sba_here_there` 的详情横条
- **THEN** 标题 "You're in Tokyo. Your PC's in Austin. Close enough." 显示为一段，"Close enough." 为强调色；右侧为夜昼分割插画，标注 Tokyo 23:40 与 Austin 08:40

#### Scenario: 手机横条

- **WHEN** 访客在宽度 375px 的视口中看到 `sba_fps_hud` 的详情横条
- **THEN** 插画位于上方，标题、副标题和 CTA 依次排在插画下方

### Requirement: 列表与详情广告的出站链接与点击上报

列表卡片与详情横条 MUST 整体可点击：在广告任意位置点击，效果 MUST 与点击 CTA 相同。广告内 MUST 只有一个链接，即 CTA，键盘 Tab 只停留一次。CTA MUST 在新标签页打开该条广告的目标链接，带 `rel="sponsored noopener"`、`utm_source=winstall.app`、`utm_medium=referral`、该条广告的 `utm_campaign`，以及按广告位生成的 `utm_content`：列表页为 `apps-list-<编号>`，详情页为 `app-detail-<编号>`，编号与该条广告在首页使用的编号相同。

已同意的用户点击时，站点 MUST 推送且只推送一条 `ws_ad_click`，`ad_placement` 在列表页（含 `/category`）为 `apps-list`，在详情页为 `app-detail`，`ad_id` 与 `ad_product` 为该条广告的值。

#### Scenario: 点击列表卡片

- **WHEN** 已同意的用户在 `/category/development` 点击 `sba_bill_cut` 卡片的标题
- **THEN** 新标签页打开带 `utm_content=apps-list-4` 的目标链接，`dataLayer` 出现一条 `ws_ad_click`，`ad_placement` 为 `apps-list`，`ad_id` 为 `sba_bill_cut`

#### Scenario: 点击详情横条

- **WHEN** 已同意的用户点击详情横条 `sba_fps_hud` 的 CTA
- **THEN** 新标签页打开带 `utm_content=app-detail-2` 的目标链接，`dataLayer` 出现一条 `ws_ad_click`，`ad_placement` 为 `app-detail`

### Requirement: 列表与详情广告的动画

列表卡片与详情横条的动画 MUST 只用于装饰，MUST 在广告进入视口后才开始播放。`billCut` 详情横条的剪账单动画 MUST 只播放一次，总时长不超过 3 秒，结束后停在最终画面；`billCut` 列表卡片只播放印章落下。系统开启"减少动画"偏好时 MUST NOT 播放动画，MUST 直接显示最终画面；`classic` 提供了静态配图时 MUST 显示静态配图。

#### Scenario: 滚到底部才播放

- **WHEN** 访客打开某个 App 详情页，`sba_bill_cut` 横条在首屏之外
- **THEN** 横条进入视口之前账单未被剪开；进入视口后播放一次剪账单动画并停在最终画面

#### Scenario: 减少动画

- **WHEN** 访客的系统开启了"减少动画"，列表页展示 `sba_bill_cut` 卡片
- **THEN** 卡片直接显示已落下的印章，没有印章落下的过程
