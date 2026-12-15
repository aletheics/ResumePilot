# 后端使用本地 JSON 文件存储

Status: accepted (2026-12-10)

比赛周期短（约 10 天），引入 Postgres / Redis 等外部依赖会增加部署和演示成本。数据量是个人级简历，JSON 文件
足够。

## 决定

- 数据文件：`apps/server/data/db.json`（已 gitignore），结构 `{ users, resumes, aiSettings }`，类型在
  `apps/server/src/types.ts` 的 `DbShape`。
- 读写通过 `lib/db.ts`：`readDb()` 读缓存；`mutateDb()` 串行执行「读-改-写」，先写临时文件再 rename，避免写坏。
- 所有写入的简历数据先经过 `normalizeResumeData()` 收敛成稳定结构并补默认值；旧记录缺少的字段（如 `template`、
  `campus`、`awards`）读取时也要能回填默认值。
- 并发写入靠进程内 Promise 链保证顺序，不做跨进程锁。

## 后果

- 新增字段必须给默认值，不能假设文件里已有该字段。
- 删除 / 重命名已持久化字段需要显式迁移或兼容读取。
- 部署时需要挂载持久化磁盘，否则重启或重新部署会丢数据（演示环境可接受）。
- 如果未来要换数据库，接口层（`routes/*`）基本不动，替换 `lib/db.ts` 的实现即可。
