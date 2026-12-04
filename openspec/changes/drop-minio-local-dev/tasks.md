# Tasks

## 1. 移除 MinIO 引用

- [ ] 1.1 更新 `.env.example` 中 `AWS_ENDPOINT` 注释，去掉 MinIO、`docker-compose.dev.yml`、`init-minio.sh` 引用，说明仅用于 S3 兼容存储、AWS S3 留空、本地开发使用 S3 测试账号
- [ ] 1.2 更新 `utils/s3Client.js` 中自定义 endpoint 与 `forcePathStyle` 的注释，去掉 MinIO 字样，行为不变
- [ ] 1.3 删除 `init-minio.sh`（待确认）

## 2. 验证

- [ ] 2.1 全仓库搜索 `minio`（不区分大小写，排除 `node_modules`），确认无残留引用
- [ ] 2.2 执行 `npm test`，确认全部测试通过

## Workflow follow-up

- 审核通过后执行归档操作。
