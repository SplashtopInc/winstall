# favorite-fly-animation Specification

## Purpose

已登录用户在 App 详情页或 Pack 详情页收藏时，让一颗心形从收藏按钮飞进顶栏的 “My favorites” 入口并让入口弹跳一次，告诉用户收藏放到了哪里。动画只是装饰，不改变收藏行为。

## Requirements

### Requirement: 收藏时心形飞向顶栏收藏入口

已登录用户在 App 详情页或 Pack 详情页点击处于未收藏状态的收藏按钮时，系统 MUST 在点击后立即播放一段动画：一颗心形从该按钮中心出发，沿向上拱起的弧线移动到顶栏 “My favorites” 控件中心，然后移除。心形 MUST 使用强调色并填充。飞行元素 MUST 带 `aria-hidden`，MUST NOT 拦截鼠标事件，MUST NOT 改变页面布局。动画 MUST NOT 延迟或阻塞收藏请求，收藏请求失败时也 MUST NOT 回放或撤销动画。

#### Scenario: 详情页收藏

- **WHEN** 已登录用户在 App 详情页点击未收藏的收藏按钮
- **THEN** 一颗心从按钮飞到顶栏 “My favorites” 图标，到达后消失

#### Scenario: Pack 详情页收藏

- **WHEN** 已登录用户在 Pack 详情页点击未收藏的收藏按钮
- **THEN** 一颗心从按钮飞到顶栏 “My favorites” 图标，到达后消失

### Requirement: 落点反馈

心形到达后，落点控件 MUST 做一次短暂的缩放弹跳，控件中的心形图标 MUST 在弹跳期间染成强调色后恢复原样。弹跳结束后控件的样式 MUST 与动画前一致。

#### Scenario: 图标接住心形

- **WHEN** 飞行的心形到达顶栏 “My favorites” 图标
- **THEN** 图标放大再回弹，期间心形呈强调色，结束后恢复

### Requirement: 不播放动画的情况

以下情况 MUST NOT 播放飞行动画或落点反馈：点击已收藏的按钮（取消收藏）；未登录或 session 尚未就绪时点击（打开登录弹窗）；登录完成后自动续做的收藏；用户系统设置了 `prefers-reduced-motion: reduce`；浏览器不支持 Web Animations；页面上没有可见的落点。这些情况下收藏行为 MUST 与原来一致。

#### Scenario: 取消收藏

- **WHEN** 已登录用户点击已收藏的按钮
- **THEN** 取消收藏，且不出现飞行的心形

#### Scenario: 未登录点击

- **WHEN** 未登录用户点击收藏按钮
- **THEN** 打开登录弹窗，且不出现飞行的心形

#### Scenario: 减少动态效果

- **WHEN** 用户系统开启了“减少动态效果”后点击未收藏的按钮
- **THEN** 正常收藏，且不出现飞行的心形与落点弹跳

### Requirement: 窄屏落点

窄屏（≤ 900px）下，顶栏下拉菜单收起时，“My favorites” 控件不可见，落点 MUST 改为下拉菜单按钮；下拉菜单展开时，落点 MUST 是菜单内的 “My favorites” 项。

#### Scenario: 菜单收起时

- **WHEN** 窄屏且下拉菜单收起，已登录用户点击未收藏的按钮
- **THEN** 心形飞到下拉菜单按钮，菜单按钮弹跳一次
