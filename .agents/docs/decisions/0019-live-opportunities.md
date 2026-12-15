# 实习机会接入实时岗位数据

Status: accepted (2026-12-15)

## 决定

- 后端新增公开接口 `GET /api/opportunities?q=`（`apps/server/src/lib/opportunities.ts`、`routes/opportunities.ts`），以 provider 适配层聚合岗位：
  - `ncss`：国家大学生就业服务平台（24365）公开岗位列表接口，实时数据，保留来源渠道（含智联招聘、国聘、高校就业网等）与原岗位链接；默认取最新 3 页实习岗，关键词搜索取 5 页并筛选实习/见习岗。
  - `feed-*`：可选，通过环境变量 `OPPORTUNITY_FEED_URLS`（逗号分隔的 JSON 地址）追加自有/授权岗位源，统一映射为前端 `Opportunity` 结构。
  - 所有外部源都不可用时回退本地示例数据并返回 `notice`，同时返回 `live`、`providers`、`fetchedAt`。
  - 结果做「公司 + 岗位 + 城市」去重、按发布时间倒序、内存缓存 10 分钟（`OPPORTUNITY_CACHE_TTL_MS` 可调）。
- 不抓取 BOSS 直聘 / 智联招聘站内页面；改为在实习机会页提供官方搜索跳转链接（`EXTERNAL_PLATFORMS`）。
- 前端「实习机会」页改为请求接口，展示实时状态、更新时间、来源渠道、刷新按钮、原岗位链接与「查看原岗位」按钮。

## 后果

- 页面默认可展示真实、每日更新的实习岗位；网络或 24365 接口不可用时自动降级为示例数据并明确提示。
