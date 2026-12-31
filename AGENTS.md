
## 技术栈

- 语言与模块: JavaScript (应用与组件以 ESM 为主，部分服务端与脚本混用 CommonJS)
- 运行时: Node.js 22
- 框架: Next.js
- 包管理器: npm
- 测试框架: Node.js 原生测试框架

## 项目结构

- components/       - React UI 组件
- ctx/              - React 上下文模块
- data/             - 静态配置数据
- docs/             - 面向开发者和维护人员的说明，指南和手册
- hooks/            - React 钩子模块
- lib/              - 公共库文件
- openspec/         - 面向AI的SDD规范
- pages/            - React 页面模版
- public/           - 静态页面资源
- service/          - 服务模块
- styles/           - 静态 CSS 式样文件
- sw/               - Service Worker 缓存策略文件
- test/             - 单元测试
- third-party/      - 第三方工程源码，仅作参考，不参与工程依赖和业务逻辑
- utils/            - 公共库文件

## 项目规范

所有开发工作必须遵循以下规范文档，如果无法读取规范文档，请明确告知用户，不要自行假设规范内容:

- 需求规范: openspec/specs/**/spec.md
- 架构设计: openspec/specs/**/design.md

## 关键约定

- **命名规范**: 文件名、变量和函数名使用 `lowerCamelCase`，常量使用 `UPPER_SNAKE_CASE`，API 路由使用 `kebab-case` 小写复数形式（如 `/apps/trending`），手册与指南文档使用 `kebab-case`。
- **语言规范**: 文档、需求设计、任务规划与语义解释使用中文书写；代码注释使用英文。
- **公开 URL 硬约束**: 网站页面路径 `/apps/:id`（App 详情）、`/packs/:id`（Pack 详情）、`/apps`（Apps 列表）、`/packs`（Packs 列表）不得变更，不得改成别的规范路径（含重定向）。查询参数不在此约束内。详见 `openspec/specs/public-urls/spec.md`。
- **现代 Web 原生优先**: 实现新组件、新页面或重构交互时，必须优先调用 `modern-web-guidance` 检索现代 Web 原生 HTML/CSS/JS 方案（如 `<dialog>`、`popover`、CSS Anchor Positioning、`appearance: base-select`、原生表单与 CSS 布局/动画能力），避免引入额外的第三方 UI 依赖或手写 `createPortal`/全局事件监听 Hack；对非 Baseline Widely Available 的特性需按指南提供轻量渐进增强回退。

## 常用命令

- `npm run dev`         # 启动开发服务器，端口3000
- `npm run test`        # 运行单元测试

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
