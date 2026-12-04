# Spec Delta

## ADDED Requirements

### Requirement: Instant installer 缓存对象只能由服务端在回调鉴权后写入

构建器收到的上传 URL MUST 只授权写入每次构建随机生成的暂存位置，MUST NOT 授权写入被缓存命中路径分发的 `installers/<hash>.exe`。被分发的缓存对象 MUST 只由服务端在构建回调鉴权通过后，从暂存位置复制写入。构建回调 URL MUST 携带每次构建随机生成的一次性 `token`；回调接口 MUST 在 token 缺失或不匹配时拒绝请求且不改变任务状态，校验通过后 MUST 立即作废该 token。

#### Scenario: 构建完成后旧上传 URL 无法改变已分发的安装包
- **GIVEN** 某配置的构建已完成，回调已鉴权通过，缓存对象已由服务端写入
- **WHEN** 任何持有该次构建上传 URL 的一方在其有效期内再次上传任意内容
- **THEN** 后续请求同一配置的 `POST /api/installer` 返回的 `downloadUrl` MUST 仍指向服务端写入的原安装包

#### Scenario: 缺失或错误 token 的回调被拒绝
- **GIVEN** 某配置的构建正在进行
- **WHEN** 调用方请求 `GET /api/installer/callback?taskId=<hash>` 且未携带 `token` 或携带错误的 `token`
- **THEN** 响应 MUST 为 HTTP 403
- **AND** 随后的 `GET /api/installer/status?taskId=<hash>` MUST 仍返回 HTTP 202（进行中）

#### Scenario: 正确 token 的回调完成任务
- **GIVEN** 某配置的构建正在进行，构建器已把安装包上传到暂存位置
- **WHEN** 构建器请求收到的回调 URL（含正确的 `token`）
- **THEN** 响应 MUST 为 HTTP 200
- **AND** 随后的 `GET /api/installer/status?taskId=<hash>` MUST 返回 HTTP 200 且包含 `downloadUrl`

#### Scenario: 回调 token 不可重放
- **GIVEN** 某次构建的回调已使用正确的 `token` 成功完成
- **WHEN** 调用方再次使用同一回调 URL 发起请求
- **THEN** 响应 MUST 为 HTTP 404

#### Scenario: 暂存对象缺失时回调失败且任务可重新构建
- **GIVEN** 某配置的构建正在进行，但暂存位置不存在安装包
- **WHEN** 构建器使用正确的 `token` 请求回调 URL
- **THEN** 响应 MUST 为 HTTP 500，且包含通用错误文案与 `correlationId`
- **AND** 随后的 `GET /api/installer/status?taskId=<hash>` MUST 返回 HTTP 404
- **AND** 随后对同一配置的 `POST /api/installer` MUST 重新触发构建
