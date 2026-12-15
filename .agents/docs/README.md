# Agent docs

给编码 Agent 的长期参考文档。全部在 git 中，每次检出都存在。

| 路径 | 内容 |
| --- | --- |
| `decisions/` | 决策记录：决定了什么、为什么、什么情况会重新讨论 |
| `runbooks/` | 操作手册：本地开发、排障流程 |
| `../skills/` | 仓库技能：`.agents/skills/<name>/SKILL.md` |

根目录 `AGENTS.md` 是索引（硬性规则、命令、归属表、注意事项）；`CODING_STANDARDS.md` 是评审规则；
`apps/web/DESIGN.md` 是前端设计系统与约束。

## 写什么、写到哪

- **长期、可公开的约定 / 决策 / 流程**：放进这里。文件名按主题，不带工单号。
- **设计系统约束**：`apps/web/DESIGN.md`。
- **用户向说明**：根目录 `README.md`。
- **可复用流程**：`.agents/skills/<name>/SKILL.md`，带 frontmatter 的 `name` 和 `description`。
- **工单 / 会话记录、临时交接**：不要写进仓库文件；放在提交信息或对话里。

新的决策记录编号递增：`decisions/<NNNN>-<topic>.md`，正文第一行是标题，第二行是
`Status: accepted (YYYY-MM-DD)`，然后写背景、决定和后果。
