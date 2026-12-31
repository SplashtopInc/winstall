# 服务端 HTTP 代理架构设计

## 概述

本项目通过**双代理架构**支持标准代理环境变量（`HTTP_PROXY` / `HTTPS_PROXY` / `NO_PROXY`），分别覆盖基于 `undici` 的标准 `fetch()` 请求与基于 Node.js 原生 `https` 模块的 `next-auth` OAuth 请求（对应需求见 [spec.md](./spec.md)）。

## 双代理实现方案

| 适用范围 | 底层网络库 | 代理实现 | 配置位置 |
| :--- | :--- | :--- | :--- |
| 服务端 `fetch()`（`fetchWinstallAPI`、SSR/ISR、API 路由） | `undici` | `EnvHttpProxyAgent` + `setGlobalDispatcher()` | `utils/proxyConfig.js`、`pages/_app.js` |
| `next-auth` Twitter OAuth 认证 | `openid-client`（原生 `https`） | `tunnel.httpsOverHttp` 注入 `httpOptions.agent` | `pages/api/auth/[...nextauth].js` |

### 1. 全局 `undici` 代理与加载顺序
- `utils/proxyConfig.js` 使用 `undici` 内置的 `EnvHttpProxyAgent` 并通过 `setGlobalDispatcher()` 设置全局代理（单例模式）。
- `EnvHttpProxyAgent` 原生支持大小写不敏感的 `HTTP_PROXY`、`HTTPS_PROXY` 与 `NO_PROXY`（支持精确主机名、IP、域名后缀 `.corp` 及 CIDR 网段如 `192.168.0.0/16`、`10.0.0.0/8`、`172.16.0.0/12`）。
- **关键约束**：`pages/_app.js` 必须在服务端（`typeof window === 'undefined'`）所有模块 `import` 之前同步执行 `require('../utils/proxyConfig')`，防止其他模块提前缓存未配置代理前的原生 `fetch`。

### 2. `next-auth` 专用 `tunnel` 适配
- `next-auth` v4 底层依赖的 `openid-client` 使用 Node.js 原生 `http`/`https` 模块，不受 `undici` 全局 Dispatcher 影响，且不自动读取 `HTTP_PROXY`。
- `pages/api/auth/[...nextauth].js` 顶部先导入 `utils/proxyConfig.js`，当存在代理环境变量时，通过 `tunnel.httpsOverHttp` 构造代理 agent 并传入 `TwitterProvider({ httpOptions })`，同时设置 `timeout: 10000` 避免 Token Exchange 阶段超时。

## 关键注意事项

- `NO_PROXY` 必须包含 `localhost,127.0.0.1` 等本地与内网地址，确保 OAuth 本地回调与内网服务直连而不经过代理。
- 客户端浏览器的 `fetch()` 请求由用户浏览器自行处理，不受服务端代理配置影响。
