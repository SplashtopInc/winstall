# Proposal

## Why

本地开发流程不再使用 MinIO：后续改用真实 S3 测试账号或其他存储方案进行开发，不再需要维护 MinIO 兼容性。工程中仍残留指向 MinIO 的脚本、示例配置注释与代码注释，其中 `.env.example` 引用的 `docker-compose.dev.yml` 已不存在，容易误导新成员。

## What Changes

- 更新 `.env.example` 中 `AWS_ENDPOINT` 的注释：去掉 MinIO、`docker-compose.dev.yml`、`init-minio.sh` 的引用，改为说明该变量仅用于 S3 兼容存储的自定义 endpoint，使用 AWS S3 时留空；本地开发使用 S3 测试账号。
- 更新 `utils/s3Client.js` 中自定义 endpoint 相关注释：去掉 MinIO 字样，改为通用的 S3 兼容存储说明。保留 `AWS_ENDPOINT` 与 `forcePathStyle` 的现有行为（为后续可能替换的 S3 兼容存储方案保留）。
- 删除 `init-minio.sh`（**待确认**：项目成员表示会自行拆除 MinIO；若希望由本变更一并删除仓库中的脚本，保留此项，否则移除此项）。
- openspec `specs/**/spec.md` 与 `specs/**/design.md` 中没有指定 MinIO 的需求或决策，无需修改。

## Capabilities

### New Capabilities
<!-- 无 -->

### Modified Capabilities
<!-- 无：仅文档、注释与开发脚本调整，不改变任何需求 -->

## Impact

- 受影响文件：`.env.example`、`utils/s3Client.js`（仅注释）、`init-minio.sh`（待确认是否删除）
- 运行时行为：无变化。
- 开发流程：本地开发需配置真实 S3 测试账号（`AWS_S3_BUCKET`、`AWS_ACCESS_KEY_ID`、`AWS_ACCESS_KEY_SECRET`、`AWS_REGION`）。
