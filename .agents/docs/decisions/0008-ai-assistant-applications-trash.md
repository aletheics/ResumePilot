# AI 改简历助手、投递管理与回收站

Status: accepted (2026-12-15)

参照 Reactive Resume 的 `features/assistant`、`features/applications`、`features/trash`、`features/command-palette`，
为 ResumePilot 补齐缺失的求职闭环能力。

## 决定

- **AI 改简历助手**：`POST /api/ai/assistant` 接收 `{ resume, instruction, targetJob? }`，返回
  `AssistantResult { reply, suggestions, provider, notice? }`。配置了 OpenAI 兼容接口时走
  `rewriteWithAiProvider`（严格 JSON、不得编造事实），否则走 `buildMockRewrite` 本地规则。
  编辑器新增「AI 助手」标签页（`AssistantPanel`），建议可单条或全部应用，应用后自动保存。
- **投递管理**：`db.applications` 存储 `ApplicationRecord`（公司、岗位、城市、薪资、阶段、投递日期、截止日期、
  JD、关联简历、备注）；`/api/applications` 提供 CRUD；前端 `/applications` 看板按阶段分列，支持新建/编辑/删除，
  关联简历可一键跳去 AI 优化。
- **回收站**：`Resume.deletedAt` 实现软删除。`DELETE /api/resumes/:id` 改为移入回收站；
  `GET /api/resumes/trash`、`POST /api/resumes/:id/restore`、`DELETE /api/resumes/:id/purge` 提供列表 / 恢复 / 彻底删除；
  正常列表与详情自动过滤已删除记录。
- **命令面板**：`Ctrl/Cmd + K` 打开 `CommandPalette`，可跳转页面、搜索简历、新建简历。
- AI 助手提示词要求「只改写已有内容、不编造数字与经历」，需要量化时提示用户填写真实数据。

## 后果

- `db.json` 新增 `applications` 数组；`lib/db.ts` 读取时对旧文件缺字段做默认值兼容。
- 删除简历从硬删除变为软删除，`ResumeSummary` 增加 `deletedAt` 字段。
- 新增路由 `/applications`、`/trash`，侧边栏新增「投递管理」「回收站」。
