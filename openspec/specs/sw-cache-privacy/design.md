# Service Worker 缓存与隐私隔离设计

## 背景与根因

1. **Build ID 变更导致的 400 错误**：每次 Next.js 构建会生成新的 `BUILD_ID` 并改变 `/_next/static/<BUILD_ID>/...` 路径。若旧版 Service Worker（Serwist）预缓存并拦截了旧路径请求，升级后就会向服务端请求已不存在的构建产物而返回 400/404。
2. **跨源凭据泄露风险**：浏览器直连 `winstall-api` 属于跨源请求，默认会命中 Serwist `defaultCache` 末尾的 `cross-origin` `NetworkFirst` 规则。由于 Cache API 仅以 URL 为键、不包含 `Authorization` 请求头，带用户 JWT 的私有响应若被写入缓存，可能在弱网/离线或换账号时泄露给同浏览器其他用户。

## 核心设计（`sw/sw.ts` 与 `sw/cachePrivacy.js`）

### 1. 预缓存清单过滤
`sw/sw.ts` 对 `self.__SW_MANIFEST` 进行过滤，仅预缓存相对稳定的 CSS 与字体资源（`.css`、`.woff2`），排除 `/_next/static/` 下随构建频繁变更的 JS chunk。

### 2. 运行时缓存策略优先级
`runtimeCaching` 按以下顺序匹配：
1. **带 `Authorization` 的请求（最高优先级）**：通过 `hasUserCredentials(request)` 识别，使用 `NetworkOnly`，绝不读写 Cache Storage；判断仅依据请求头，不依赖运行时动态变化的 API origin。
2. **`/_next/static/` 静态资源**：使用 `NetworkFirst`（`cacheName: 'next-static-resources'`，超时 10 秒），优先保证构建版本一致，仅在网络不可用时回退缓存。
3. **外部追踪脚本**：`NetworkOnly`，永不缓存。
4. **其余请求**：回退至 `defaultCache`（不带凭据的公共跨源读取仍保持原有 1 小时 `NetworkFirst` 策略）。

### 3. 生命周期与历史缓存清理
- 安装配置启用 `skipWaiting: true`、`clientsClaim: true` 与 `navigationPreload: true`，并在 `pages/_app.js` 中调用 `registration.update()` 主动触发更新检查。
- 新版本 Service Worker 在 `activate` 事件中执行 `purgeLegacyCaches(self.caches)`，一次性删除历史遗留的 `cross-origin` 与 `apis` 缓存，清理失败不阻塞激活。
- `hasUserCredentials` 与 `purgeLegacyCaches` 抽离于无 `self` 依赖的 `sw/cachePrivacy.js`，由 Node 原生单元测试 `test/swCachePrivacy.test.js` 覆盖。
