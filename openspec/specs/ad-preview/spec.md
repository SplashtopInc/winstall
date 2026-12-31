# ad-preview Specification

## Purpose
通过查询参数 `?ad=<id>` 在页面上直接展示指定的一条广告，用于检查广告效果。首页 banner、Apps 列表页与 App 详情页都从同一份 banner 广告列表预览，不受地区和 A/B 分组限制。预览不改变访客原有的分组与会话选择，也不计入广告统计。
## Requirements
### Requirement: 通过 ?ad= 预览指定广告

页面地址带查询参数 `ad` 时，系统 MUST 取其去掉首尾空白后的值作为预览广告 id。值为空时视为没有该参数。

- 首页 banner、Apps 列表页与 App 详情页的广告位：若 banner 广告列表中存在该 id、且版式为前端认识的值，广告位 MUST 直接展示这一条（首页为 banner，列表页为列表卡片，详情页为详情横条），不论它属于哪个 A/B 实验、后端会为当前地区返回什么。此时系统 MUST NOT 请求该广告位的 `GET /ads`，MUST NOT 读取或改写接口结果缓存与 A/B 分组记录。
- banner 广告列表中没有该 id（或版式不被认识）时，广告位 MUST 忽略这个参数，按原有规则选择广告，且 MUST NOT 报错。

预览展示的广告 MUST 使用与正常展示相同的版式、文案、出站链接和 UTM 参数。

#### Scenario: 预览其它实验的首页广告

- **WHEN** 后端为当前地区返回 `sba_home_ab_1` 的广告，访客打开 `/?ad=sba_bill_cut`
- **THEN** banner 直接展示 `billCut` 版式的 `sba_bill_cut`，不出现等待接口的占位，浏览器中的 A/B 分组记录保持不变

#### Scenario: 未知 id 被忽略

- **WHEN** 访客打开 `/?ad=no_such_ad`
- **THEN** 首页 banner 按原有规则选择广告，页面不报错

#### Scenario: 预览列表卡片与详情横条

- **WHEN** 访客打开 `/apps?ad=sba_here_there`，再打开 `/apps/Microsoft.VisualStudioCode?ad=sba_here_there`
- **THEN** 列表页第 1 个应用之后直接展示 `sba_here_there` 的列表卡片，详情页底部直接展示它的详情横条；两页都不请求 `GET /ads`，A/B 分组记录不变

#### Scenario: 预览停用的货架广告

- **WHEN** 访客打开 `/apps?ad=aem-fleet-deploy`，该 id 只存在于已删除的旧货架广告列表
- **THEN** 列表页忽略该参数，按原有规则选择广告，页面不报错

#### Scenario: banner 的 id 不影响货架广告

- **WHEN** 访客打开 `/apps?ad=sba_fps_hud` 看到 `sba_fps_hud` 的列表卡片，随后不带 `ad` 参数打开某个 App 详情页
- **THEN** 详情页按原有规则请求 `GET /ads?placement=app-detail` 选择广告，预览不会被沿用

### Requirement: 预览广告不上报

预览展示的广告 MUST NOT 推送 `ws_ad_impression`；点击预览展示的广告时，站点 MUST NOT 推送 `ws_ad_click`，但 MUST 照常在新标签页打开出站链接。

#### Scenario: 预览不计曝光与点击

- **WHEN** 已同意分析的用户打开 `/?ad=sba_fps_hud` 并点击 banner 的 CTA
- **THEN** 新标签页打开该广告的出站链接，`dataLayer` 不出现 `ws_ad_impression` 和 `ws_ad_click`
