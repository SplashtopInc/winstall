## 1. 更新依赖声明

- [x] 1.1 把 `package.json` 中 `next` 的声明从 `^16.3.8` 改为 `^16.4.6`，`package-lock.json` 根条目同步修改。确认 lockfile 中 `node_modules/next` 仍为 16.4.6。不改 React、`next-auth`、`@serwist/next`、脚本、Dockerfile 或 `next.config.js`。
- [x] 1.2 把 `package.json` 中 `overrides["ip-address"]` 从 `10.7.1` 改为 `10.7.6`。不把 ip-address 写入 `dependencies`。在 lockfile 中更新 `node_modules/ip-address` 的 `version`、`resolved`、`integrity`。`mongodb` 仍为 5.9.2，`socks` 仍为 2.8.11。
- [x] 1.3 确认 `package-lock.json` 的 diff 只含 1.1 与 1.2 的字段，没有删掉 `@img/sharp-*` 的 `libc` 字段，也没有其它包被重新解析。

## 2. 验证

- [x] 2.1 运行 `npm ci`，退出码为 0（同时校验 integrity）。
- [x] 2.2 `npm ls next` 显示 16.4.6（含 `@serwist/next`、`next-auth` 下的 deduped 条目），`npm ls ip-address` 显示 10.7.6 overridden。
- [x] 2.3 `npm audit` 报 0 个漏洞。
- [x] 2.4 运行 `npm test`，退出码为 0。
- [x] 2.5 运行 `npm run build`，退出码为 0，且日志是 webpack 构建。
