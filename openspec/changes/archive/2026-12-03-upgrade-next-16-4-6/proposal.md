## Why

`package.json` 把 `next` 声明为 `^16.3.8`。`package-lock.json` 自 `540f232` 起已解析为 **16.4.6**，但声明范围的下限仍允许安装已知受影响的版本：

- 2026-11-16 至 11-19 公布的 7 条 medium 告警覆盖 `>= 16.0.0, <= 16.4.4`（个别从 16.2 / 16.3 / 16.4 起），修复版本是 **16.4.5**：
  - [GHSA-f3mh-rxg3-f5g2](https://github.com/advisories/GHSA-f3mh-rxg3-f5g2) / CVE-2026-119346：Edge runtime 路由经内部响应头暴露 HttpOnly cookie。
  - [GHSA-7qx7-33qx-rqx2](https://github.com/advisories/GHSA-7qx7-33qx-rqx2) / CVE-2026-119347：图片优化的 SVG 拒绝逻辑可被绕过。
  - [GHSA-pc58-hwjq-p385](https://github.com/advisories/GHSA-pc58-hwjq-p385) / CVE-2026-119348：自托管应用转发 fetch 响应时的跨客户端响应注入与泄露。
  - [GHSA-rhh4-g77r-r9qj](https://github.com/advisories/GHSA-rhh4-g77r-r9qj) / CVE-2026-119349：`use cache` 带二进制参数时的跨用户缓存泄露与投毒。
  - [GHSA-vvgp-ww4w-46vf](https://github.com/advisories/GHSA-vvgp-ww4w-46vf) / CVE-2026-119350：Cache Components 共享 fallback shell 被请求中的占位路由参数投毒。
  - [GHSA-vc7v-qv4w-wrv8](https://github.com/advisories/GHSA-vc7v-qv4w-wrv8) / CVE-2026-119351：嵌套 `use cache` 跨 root param 泄露缓存。
  - [GHSA-mfr8-8qww-v76h](https://github.com/advisories/GHSA-mfr8-8qww-v76h) / CVE-2026-119790：经 `unstable_cache()` 调用 `use cache` 函数时跨 root param 泄露信息。
- `^16.3.8` 也允许 16.3.8 至 16.4.0。这一区间还受 2026-10-22 公布的两条 critical RCE（[GHSA-673q-mjm6-r5xr](https://github.com/advisories/GHSA-673q-mjm6-r5xr)、[GHSA-2464-fhr4-w9xw](https://github.com/advisories/GHSA-2464-fhr4-w9xw)）和一条 high DoS（[GHSA-p3m5-59mp-jv5r](https://github.com/advisories/GHSA-p3m5-59mp-jv5r) / CVE-2026-94482）影响，修复版本是 16.4.1。

lockfile 当前解析的 16.4.6 已经避开以上告警。但本地 `node_modules` 若没按 lockfile 重装，就会停在受影响版本：实施时发现本机为 **16.4.3**。没有 lockfile 的重新解析也可能装到受影响版本。下限需要抬到已修复版本。

传递依赖 **ip-address** 也有告警：[GHSA-rxp7-6hxx-x8q5](https://github.com/advisories/GHSA-rxp7-6hxx-x8q5) / CVE-2026-111997（medium，另有重复条目 GHSA-p3hm-x653-5rc6）。`Address6` 在检查长度上限之前先做 zone identifier 匹配，耗时随输入长度呈二次方增长，一个超长字符串就能卡住进程。受影响范围 `<= 10.7.3`，修复版本 **10.7.4**。仓库的 `overrides["ip-address"]` 精确锁在 **10.7.1**（来自 `upgrade-next-16-3-3`），`npm audit` 因此报 moderate。它经 `mongodb@5.9.2` → `socks@2.8.11`（`ip-address@^10.1.1`）引入。

## What Changes

- 把 `package.json` 与 `package-lock.json` 根条目中 `next` 的声明从 `^16.3.8` 改为 `^16.4.6`。lockfile 中 `node_modules/next` 已是 16.4.6，不变。
- 把 `overrides["ip-address"]` 从 `10.7.1` 改为 **10.7.6**，lockfile 中 `node_modules/ip-address` 随之更新为 10.7.6。不把它写入 `dependencies`。
- 不升到 `next@16.5.0`，也不把 ip-address 升到 10.7.7。
- 保持 React 19.2、`next-auth@4`、`@serwist/next`、Pages Router、`--webpack` 生产构建和 `node:22-slim` Docker 不变。
- 不改页面路径、API 或用户可见行为。

## Capabilities

没有规格级产品行为变化。这是依赖安全补丁。`.openspec.yaml` 设置 `skip_specs: true`。

### New Capabilities

- 无

### Modified Capabilities

- 无

## Impact

- **依赖：** `package.json` 中 `next` 的声明与 `overrides["ip-address"]`；`package-lock.json` 中根条目的 `next` 声明，以及 `node_modules/ip-address` 的 `version`、`resolved`、`integrity`。没有其它包被重新解析。
- **运行时：** Node 引擎下限仍为 `>=20.9.0`。Dockerfile 仍为 `node:22-slim` + standalone。
- **构建：** `dev` 继续 `next dev --turbopack`；`build` / `build:docker` 继续 `--webpack`。
- **开发者：** 本地需按 lockfile 重装（`npm ci`），才能把旧的 `node_modules/next` 换成 16.4.6。
- **范围外：** 不升到 16.5 或 canary，不升级 `mongodb` / `socks`，不改 Serwist / Auth，不处理上述告警以外的 audit 项。
