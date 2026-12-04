# Tasks

> 前置：`redact-installer-presigned-url-logs` 已落地。

## 1. S3 暂存与复制

- [x] 1.1 修改 `utils/s3Client.js`：`generatePutPresignedUrl(uploadId, expiresIn)` 的 key 改为 `uploads/<uploadId>.exe`；新增 `promoteUpload(uploadId, taskId)`，用 `CopyObjectCommand` 复制到 `installers/<taskId>.exe` 后用 `DeleteObjectCommand` 删除暂存对象（删除失败只记录错误）

## 2. 构建请求

- [x] 2.1 修改 `pages/api/installer.js`：缓存未命中时生成 `uploadId`（`randomUUID()`）与 `callbackToken`（`randomBytes(32).toString('base64url')`），把 `token` 加入回调 URL，并写入 Redis `installer:upload:<taskId>`（TTL 3600）
- [x] 2.2 修改 `pages/api/installer.js`：用 `uploadId` 签发上传 URL；`CallbackUrl` 日志仅在 `NODE_ENV === 'development'` 时输出

## 3. 回调鉴权与复制

- [x] 3.1 修改 `pages/api/installer/callback.js`：读取 `installer:upload:<taskId>`，不存在返回 404；token 缺失或不匹配（SHA-256 后 `timingSafeEqual`）返回 403
- [x] 3.2 修改 `pages/api/installer/callback.js`：校验通过后先删除 `installer:upload:<taskId>`，S3 已配置时调用 `promoteUpload`，成功后把任务标记为完成
- [x] 3.3 修改 `pages/api/installer/callback.js`：复制失败时按现有脱敏格式返回 500 与 `correlationId`，并删除 `installer:task:<taskId>`

## 4. 验证与回归测试

- [x] 4.1 新增回调接口契约测试（lowerCamelCase 文件名）：覆盖 token 缺失/错误 → 403 且 status 仍为 202；token 正确 → 200 且 status 为 200 含 `downloadUrl`；token 重放 → 404；暂存对象不存在 → 500 含 `correlationId` 且 status 为 404。只断言 HTTP 状态码与响应体，不断言日志、S3 命令参数或 Redis 内部结构
- [x] 4.2 执行 `npm test`，确认全部测试通过
- [x] 4.3 按新的回调契约更新 `test/installerHashLifecycle.test.js`：回调请求携带 `token`（沿用该测试预置任务状态的方式预置上传记录），S3 在客户端边界 mock

## 5. 上线前运维（由项目成员手动执行）

- [x] 5.1 与 Jenkins 脚本维护者确认 `url_upload` / `url_callback` 被原样使用（已确认）
- [ ] 5.2 确认应用 S3 凭证对 bucket 内对象的权限包含 `s3:DeleteObject`（`s3:GetObject` / `s3:PutObject` 现已具备）
- [ ] 5.3 （可选）为 `uploads/` 前缀单独配置短期生命周期规则；现有 30 天规则若覆盖整个 bucket 则已兜底
- [ ] 5.4 删除 `installers/` 下全部现有对象。**须在新版本上线至少 15 分钟后执行**：上线前签发的旧上传 URL 仍直接指向 `installers/<hash>.exe`，最长有效 900 秒，过早删除会让在途旧构建重新写入旧流程的对象

## Workflow follow-up

- 审核通过并完成测试后执行归档操作；同步更新 `openspec/specs/install-export/design.md` 中 Jenkins 表单参数与缓存体系的描述。
