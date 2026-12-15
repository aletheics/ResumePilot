# Supabase 云数据库存储

Status: accepted (2026-12-15)

## 决定

- `apps/server/src/lib/db.ts` 支持三种存储后端，自动选择：
  - `postgres`：配置 `DATABASE_URL`（或 `SUPABASE_DB_URL` / `POSTGRES_URL`）时，用 `pg` 直连 Supabase Postgres，自动建表（`resumepilot_*` 5 张关系表），在事务内全量替换快照。
  - `supabase`：仅配置 `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` 时，通过 Supabase REST 读写 `resumepilot_state` 单表（`id='default'`、`data jsonb`），需先执行 `apps/server/supabase/schema.sql`。
  - `json`：都未配置时沿用本地 `apps/server/data/db.json`，本地开发零配置。
- 首次接入 Supabase 且远端为空时，自动把本地 `db.json` 迁移到远端（`SUPABASE_IMPORT_LOCAL=false` 可关闭）。
- `/api/health` 返回 `storage` 字段；启动日志打印当前存储后端。
- 凭据只允许放在服务端环境变量，不进入前端打包（禁止 `VITE_` 前缀）或仓库。

## 后果

- 部署到无持久化文件系统的平台时数据不再丢失；本地开发体验不变。
- Supabase 模式下每次读写直连远端、无进程内旧缓存；多实例同时写入时以最后一次写入为准（串行写队列仅保证单进程内顺序）。
