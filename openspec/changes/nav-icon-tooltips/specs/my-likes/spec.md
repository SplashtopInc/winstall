## MODIFIED Requirements

### Requirement: Liked page lives at /my/likes

系统 MUST 在 `/my/favorites` 提供当前用户的点赞列表页。请求 `/my/likes` 时 MUST 重定向到 `/my/favorites`，且 MUST 保留原查询字符串。除 `/my/likes` 外，系统 MUST NOT 从其它路径重定向到该页。`/my` MUST NOT 提供页面，请求 `/my` 时 MUST NOT 重定向到 `/my/favorites` 或 `/my/likes`。主导航 MUST NOT 增加指向该页的项。主题按钮之后 MUST 有一颗心形图标的收藏控件，桌面宽度下 MUST NOT 展示可见文案，窄屏下拉菜单中 MUST 展示文字 “My favorites”；其可访问名称 MUST 为 “My favorites”。已登录时激活该控件 MUST 进入 `/my/favorites`。未登录时激活该控件 MUST 打开登录弹窗，且 MUST NOT 先进入 `/my/favorites`；从该弹窗完成登录后 MUST 回到 `/my/favorites`。账户菜单 MUST NOT 包含收藏项。页面文档 MUST 带 `noindex`。静态 sitemap MUST NOT 包含 `/my/favorites` 或 `/my/likes`。系统 MUST NOT 恢复 `/users/:id`。

#### Scenario: Signed-in menu opens the page

- **WHEN** 已登录用户打开账户菜单
- **THEN** 菜单中没有进入收藏架的项，进入 `/my/favorites` 的控件是主题按钮后面的心形图标

#### Scenario: Signed-in heart opens the page

- **WHEN** 已登录用户激活主题按钮后面的 My favorites 图标
- **THEN** 浏览器打开 `/my/favorites`，且账户菜单 MUST NOT 包含收藏项

#### Scenario: Signed-out heart opens login

- **WHEN** 未登录用户激活主题按钮后面的 My favorites 图标
- **THEN** 系统 MUST 打开登录弹窗，且 MUST NOT 先进入 `/my/favorites`

#### Scenario: Bare /my is not a page

- **WHEN** 客户端请求 `/my`
- **THEN** 响应 MUST NOT 是点赞列表，且 MUST NOT 重定向到 `/my/favorites` 或 `/my/likes`

#### Scenario: Personal page stays out of the sitemap

- **WHEN** 静态 sitemap 生成
- **THEN** 其中 MUST NOT 有 `/my/favorites` 或 `/my/likes`

#### Scenario: Old likes path redirects

- **WHEN** 客户端请求 `/my/likes`
- **THEN** 响应重定向到 `/my/favorites`，且 MUST NOT 在 `/my/likes` 展示点赞列表

### Requirement: 收藏架文案使用 Favorites

导航收藏控件的可访问名称、页面主标题、文档标题，以及标签列表的无障碍名称，MUST 为 “My favorites”。该控件在桌面宽度下 MUST NOT 展示可见文字。副标题与文档描述 MUST 为 “Your favorite apps and packs.”。未登录时的登录说明标题 MUST 为 “Sign in to see your favorite apps and packs.”。Apps 空态标题 MUST 为 “No favorite apps yet”，其说明 MUST 为 “Like an app from its page to save it here for quick access later.”，并 MUST 提供 “Browse Apps”。Packs 空态标题 MUST 为 “No favorite packs yet”，其说明 MUST 为 “Like a pack from its page to bookmark it here for quick access.”，并 MUST 提供 “Browse Packs”。列表加载失败时，Apps 的说明 MUST 为 “Could not load apps.”，Packs 的说明 MUST 为 “Could not load packs.”。上述文案 MUST NOT 包含单词 liked。详情上的 Like 与 Unlike MUST 保持不变。

#### Scenario: 菜单与标题叫 Favorites

- **WHEN** 已登录用户打开 `/my/favorites`
- **THEN** 页面主标题是 “My favorites”，副标题是 “Your favorite apps and packs.”，且桌面宽度下导航上的收藏控件没有可见文字

#### Scenario: 未登录说明不说 liked

- **WHEN** 未登录用户打开 `/my/favorites`
- **THEN** 登录说明标题是 “Sign in to see your favorite apps and packs.”

#### Scenario: 空态仍用 Like 说明放入方式

- **WHEN** 已登录用户的 `GET /apps/liked` 返回 200，且 `total` 为 0
- **THEN** Apps 空态标题是 “No favorite apps yet”，说明是 “Like an app from its page to save it here for quick access later.”，并有 “Browse Apps”
