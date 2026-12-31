# 运行时配置与凭据架构设计

## 概述

winstall 的服务端与客户端服务地址全部在**运行时**通过环境变量提供。构建 Docker 镜像时不需要也不应注入任何环境地址，同一镜像可部署到开发、测试与生产等多个环境（对应需求见 [spec.md](./spec.md)）。

## 运行时环境变量

| 变量 | 用途 | 浏览器可见 |
| :--- | :--- | :--- |
| `WINSTALL_API_BASE` | `winstall-api` 对外地址，浏览器直接调用；未设内部地址时服务端也回退使用它 | 是 |
| `WINSTALL_API_INTERNAL_BASE` | 可选，服务端（SSR/ISR）访问 `winstall-api` 的内网地址 | 否 |
| `WINSTALL_ICON_BASE` | 图标服务地址，通常与 `WINSTALL_API_BASE` 相同 | 是 |
| `WINSTALL_PUBLIC_URL` | 本站对外地址，未设置时回退到 `NEXTAUTH_URL` | 出现在生成的链接中 |

禁止使用 `NEXT_PUBLIC_*` 传递服务地址：该前缀变量会在 `next build` 构建阶段固化进前端产物。

## 浏览器端地址读取机制

`pages/_document.js` 在页面服务端渲染或 ISR 再生成时将运行时地址写入 HTML `<meta>` 标签，浏览器通过 `utils/runtimeConfig.js` 读取：

- `meta[name="winstall-api-base"]` 对应 `WINSTALL_API_BASE`
- `meta[name="winstall-icon-base"]` 对应 `WINSTALL_ICON_BASE`

`WINSTALL_API_INTERNAL_BASE` 仅在服务端使用，绝不写入页面 HTML；`<meta>` 内容为空时，浏览器不会猜测或回退到其他地址。

## 构建与部署边界

- **首次访问与 ISR**：预生成页面在构建镜像时没有运行时地址。容器启动后，首次请求返回构建期页面并触发后台重新生成；随后的完整页面请求才会携带当前环境的 `<meta>` 地址。
- **本机构建隔离**：执行 `npm run build` 时若项目根目录存在 `.env`，其中的环境变量会固化进预生成页面。构建环境无关产物前需移开 `.env`（参见 `runBuild.sh`）或在 `Dockerfile` 容器内构建。
- **standalone 产物注意事项**：启用 `STANDALONE_BUILD=true` 时，Next.js 会将 `.env` 与 `.env.production` 复制到 `.next/standalone/`。`.dockerignore` 中的 `.env` 仅匹配构建上下文根目录，若使用 `Dockerfile.dev` 直接打包本机产物，该副本会进入镜像。
