## Context

见 proposal.md 的 Why。现状：`package.json` 声明 `next@^16.3.8`。`package-lock.json` 自 `540f232` 起把 `node_modules/next` 解析为 **16.4.6**，但根条目的声明仍是 `^16.3.8`。实施前本机 `node_modules/next` 为 **16.4.3**，没有按 lockfile 重装。`overrides["ip-address"]` 是精确的 `10.7.1`，由 `mongodb@5.9.2` → `socks@2.8.11`（`ip-address@^10.1.1`）引入。

应用只用 Pages Router（`pages/`，无 `app/`），有 `proxy.js`。代码里没有 `use cache`、`unstable_cache`、Cache Components、Edge runtime 路由、`next/image` 或 `next/og`。`next.config.js` 只包一层 `@serwist/next`，不配置 `images`。生产是自托管 Docker（`node:22-slim`，`STANDALONE_BUILD=true` 时 `output: "standalone"`）。所以 7 条 16.4.5 告警里，大多数需要的功能本应用都没用到；GHSA-pc58-hwjq-p385 针对自托管部署，不能排除。依赖扫描都会标记，因此仍要升。

npm 版本时间：`next@16.4.5` 发布于 2026-11-03，`16.4.6` 于 11-09，`16.5.0` 于 12-02（实施前一天）。`ip-address@10.7.4` 发布于 10-11，`10.7.6` 于 11-03，`10.7.7` 于 11-28。

## Goals / Non-Goals

**Goals:**

- `next` 的声明下限不再允许任何已知受影响版本，lockfile 继续解析到 **16.4.6**。
- 解析到的 `ip-address` 为 **10.7.6**，使 GHSA-rxp7-6hxx-x8q5 不再覆盖当前 lockfile。
- `npm audit` 报 0 个漏洞。
- 生产 webpack 构建与现有测试仍通过。

**Non-Goals:**

- 升到 16.5 或更新的 minor。
- 升级 `mongodb` 或 `socks`。
- 改 Serwist、Auth、React、Node 引擎、Dockerfile、构建脚本或 `next.config.js`。
- 处理以上告警以外的 audit 项。

## Decisions

### 1. next 声明改为 `^16.4.6`，不用 `~`

**选择：** 把声明从 `^16.3.8` 改为 `^16.4.6`。lockfile 里的 `node_modules/next` 保持 16.4.6。

**理由：** 16.4.5 是 7 条告警的修复版本。16.4.6 是 16.4 线最新补丁，已发布近一个月，在仓库里也已被 lockfile 采用。caret 与仓库其它依赖一致，实际版本由 lockfile 锁住。

**备选：** `~16.4.6`。不采用：会挡住以后的 minor 安全升级，也与仓库其它依赖的 caret 不一致。

**备选：** 升到 16.5.0。不采用：实施前一天才发布，且是 minor，不在本 change 的评估范围内。

### 2. 不让 `npm install` 重排 lockfile

**选择：** 从 HEAD 的 `package-lock.json` 出发，只改根条目中 `next` 的声明和 `node_modules/ip-address` 的 `version` / `resolved` / `integrity`（取自 npm 安装 10.7.6 时生成的值），然后用 `npm ci` 校验。

**理由：** 本机 npm 运行 `npm install` 时会删掉 `@img/sharp-*` 条目里的 `libc` 字段（`glibc` / `musl`）。这只是 npm 版本不同带来的格式差异，不是依赖变化。删掉后，Linux 上 sharp 预编译包的 libc 匹配信息会丢失。手工最小改动能让 diff 只含本 change 的内容。

**备选：** 直接提交 `npm install` 的结果。不采用：会带进与本 change 无关的 `libc` 改动。

### 3. ip-address 精确锁到 10.7.6

**选择：** `overrides["ip-address"]` 从 `10.7.1` 改为 `10.7.6`，仍用精确版本。

**理由：** 修复版本是 10.7.4。10.7.6 是 10.7 线中已发布一个月的较新补丁，`socks` 的 `^10.1.1` 范围接受它。10.7.7 发布不到一周。精确锁定沿用 `upgrade-next-16-3-3` 对 sharp、ip-address 的做法，避免 caret 解析到未评估的新补丁。

**备选：** 只锁到修复版本 10.7.4。不采用：10.7.5、10.7.6 是同一补丁线上更晚的版本，没有新告警，按时间也已稳定。

**备选：** 升级 `mongodb` 以带动新的 `socks` / `ip-address`。不采用：Mongo 版本升级不在这条告警的修复路径上。

## Risks / Trade-offs

- **[Risk] 本地或 CI 的 `node_modules` 仍是旧版 next。** → Mitigation：CI 与 Docker 本来就按 lockfile 安装。本地开发者执行 `npm ci`。
- **[Risk] 手改 lockfile 写错 `integrity`。** → Mitigation：`npm ci` 会校验 integrity，不一致时直接失败。实施时 `npm ci` 已通过。
- **[Trade-off] 本应用没用到大多数受影响功能。** → 仍升级，否则依赖扫描会继续告警，且以后启用这些功能时不会再想起来。

## Migration Plan

1. 改 `package.json` 中 `next` 的声明与 `overrides["ip-address"]`，并按 Decision 2 最小改动 `package-lock.json`。
2. `npm ci`，确认 `npm ls next` 为 16.4.6、`npm ls ip-address` 为 10.7.6，`npm audit` 为 0。
3. `npm test` 与 `npm run build` 通过后再合入。
4. 回滚：把 `next` 声明恢复为 `^16.3.8`、`overrides["ip-address"]` 恢复为 `10.7.1`，并把 lockfile 中对应字段改回。无数据迁移。

## Open Questions

无。
