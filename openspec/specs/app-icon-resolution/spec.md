# app-icon-resolution Specification

## Purpose

定义全站应用图标的单一解析规则与降级策略，确保应用卡片与详情页全部使用 API Server 提供的图标，并彻底退役仓库本地静态应用图标与覆盖映射。

## Requirements

### Requirement: 全站应用图标仅从 API 解析

系统 MUST 仅依据应用 `icon` 字段与运行时图标服务基础地址解析图标：`icon` 为 `http` 外链时直接使用，为文件名时在图标服务基础地址非空的情况下拼接地址。系统 MUST NOT 再回退读取仓库内的本地静态应用图标或覆盖映射。

#### Scenario: 图标服务基础地址已配置

- **WHEN** 某应用的 `icon` 为非空文件名，且图标服务基础地址非空
- **THEN** 系统 MUST 展示图标服务上的图标

#### Scenario: icon 为外链

- **WHEN** 某应用的 `icon` 以 `http` 开头
- **THEN** 系统 MUST 展示该外链图标

#### Scenario: icon 字段为空

- **WHEN** 某应用的 `icon` 为空
- **THEN** 系统 MUST 展示单字母占位

### Requirement: 图标服务基础地址取自运行时配置

图标服务基础地址 MUST 取自运行中服务器的 `WINSTALL_ICON_BASE`，MUST NOT 依赖构建期取值。不带任何地址构建出的产物，在运行时注入地址后 MUST 能在不重新构建的情况下使用该地址。

#### Scenario: 构建时无地址而运行时注入

- **WHEN** 构建时未设置 `WINSTALL_ICON_BASE`，运行中的服务器设置了它，且页面已在运行时重新生成
- **THEN** 之后的完整页面请求 MUST 按该地址加载 API 图标

### Requirement: 图标服务基础地址缺失时不发出无效请求

图标服务基础地址为空时，系统 MUST NOT 请求由 `icon` 文件名拼出的相对路径。此时若 `icon` 非空，MUST 展示通用包装盒占位图，MUST NOT 展示字母占位。

#### Scenario: 未配置基础地址且有 icon 文件名

- **WHEN** 图标服务基础地址为空，且某应用的 `icon` 为非空文件名
- **THEN** 系统 MUST 展示通用包装盒占位图，且 MUST NOT 请求 `/icons/` 路径，MUST NOT 展示字母占位

### Requirement: 浏览器端图标加载失败时降级为包装盒占位

API 图标在浏览器端加载失败时，系统 MUST 切换为通用包装盒占位图，MUST NOT 改为字母占位或请求本地静态图标。

#### Scenario: API 图标加载失败

- **WHEN** API 图标在浏览器端加载失败
- **THEN** 图标槽切换为通用包装盒占位图，而不是字母占位

### Requirement: 分类精选页与全站图标解析一致

`/express` 页面的应用卡片 MUST 与站内其他应用图标遵循同一套解析与降级规则。

#### Scenario: 分类精选页展示 API 图标

- **WHEN** `/express` 页面的某应用带有可用的 API 图标
- **THEN** 该卡片 MUST 展示 API 图标
