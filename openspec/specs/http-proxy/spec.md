# http-proxy Specification

## Purpose

规范服务端在需要通过 HTTP/HTTPS 代理访问外部网络时的行为契约：通过标准代理环境变量统一启用代理，并遵循 `NO_PROXY` 规则自动绕过本地与内网地址，确保业务请求与第三方 OAuth 认证请求均能正确路由。

## Requirements

### Requirement: 服务端对外 HTTP 请求支持标准代理环境变量

当服务端运行环境配置了 `HTTP_PROXY`、`HTTPS_PROXY`、`http_proxy` 或 `https_proxy` 时，服务端发起的对外 HTTP/HTTPS 请求（包含后端 API 调用与服务端渲染/API 路由中的对外请求）MUST 自动通过配置的代理服务器转发，业务调用方 MUST NOT 需要手动传递代理参数。当未配置任何代理环境变量时，请求 MUST 直接连接目标地址。

#### Scenario: 配置代理后对外请求走代理转发
- **WHEN** 服务端环境变量设置了 `HTTP_PROXY` 或 `HTTPS_PROXY` 且目标域名不在绕过列表中
- **THEN** 服务端发起的对外请求 MUST 经由该代理服务器转发

#### Scenario: 未配置代理时直连目标服务
- **WHEN** 服务端未设置任何代理环境变量
- **THEN** 服务端发起的对外请求 MUST 直接连接目标主机，不尝试连接代理

### Requirement: 服务端 OAuth 认证请求支持代理配置

当服务端配置了代理环境变量时，第三方 OAuth 认证流程（如 Twitter OAuth 授权令牌交换与用户信息获取）发起的服务端网络请求 MUST 同样通过代理转发，MUST NOT 因底层网络库差异而绕过代理或超时失败。

#### Scenario: 启用代理时 OAuth 令牌交换走代理
- **WHEN** 服务端环境变量设置了 `HTTP_PROXY` 或 `HTTPS_PROXY`，用户完成第三方 OAuth 回调后服务端发起令牌交换请求
- **THEN** 令牌交换与用户信息请求 MUST 通过配置的代理服务器完成

### Requirement: 代理遵循 NO_PROXY 绕过本地与内网地址

当服务端配置了 `NO_PROXY` 或 `no_proxy` 环境变量时，匹配绕过规则的主机（包括精确主机名、IP 地址、域名后缀及 CIDR 网段）MUST 直接连接，MUST NOT 经过代理服务器转发。

#### Scenario: 本地回环地址直连不走代理
- **WHEN** 同时设置了 `HTTP_PROXY` 与包含 `localhost,127.0.0.1` 的 `NO_PROXY`，服务端请求本地服务或本地回调地址
- **THEN** 该请求 MUST 直接连接本地地址，不经过代理服务器

#### Scenario: 匹配域名后缀或 CIDR 网段直连
- **WHEN** `NO_PROXY` 配置了域名后缀（如 `.corp`）或 CIDR 网段（如 `192.168.0.0/16`），服务端请求匹配该规则的内网服务
- **THEN** 该请求 MUST 直接连接目标内网服务，不经过代理服务器
