# ResumePilot: agent instructions

ResumePilot 是一个面向中国大学生校招/实习场景的 AI 简历优化工具。Monorepo（pnpm workspaces）：
`apps/web`（React + Vite + Tailwind v4 + shadcn/ui）、`apps/server`（Express + 本地 JSON 文件存储）。

本文件是给编码 Agent 的索引，只放硬性规则和指针；具体细节在链接的文档里。脚本和实际代码优先于文档。

## 硬性规则

- 编辑前先看 `git status --short`，不要动与本任务无关的改动。
- 提交信息用 Conventional Commits（`feat:` / `fix:` / `chore:` / `docs:` / `refactor:`）。不要加 AI 署名或
  `Co-authored-by`。
- 凭据、真实个人简历数据、生产密钥不进入源码、日志、fixture 或提交。`.env`、`apps/server/data/db.json` 已在
  `.gitignore`，不要提交它们。
- **前后端类型是两份拷贝**：`apps/server/src/types.ts` 和 `apps/web/src/types/resume.ts`。改任何一边的数据结构，
  必须同步另一边，并让 `normalizeResumeData` 对新字段给出默认值，保证旧的 `db.json` 能正常读取。
- **UI 遵守 `apps/web/DESIGN.md`**：只用品牌 Token（靛紫 `#6254F5` 体系），不新增品牌主色；渐变、阴影、Emoji
  克制使用；图标统一用 `lucide-react`；组件优先复用 `apps/web/src/components/ui/*`。
- 所有用户可见文案用中文，错误信息要给出下一步怎么办，不用「Oops」「Something went wrong」这类空话。
- 完成前必须运行 `pnpm typecheck` 和 `pnpm build`；有失败或跳过的检查要如实说明。

## 命令

```sh
pnpm install                 # 安装依赖
pnpm dev                     # 同时启动 web(5173) 和 server(4000)
pnpm dev:web                 # 只起前端
pnpm dev:server              # 只起后端（tsx watch）
pnpm typecheck               # 前后端 TypeScript 检查
pnpm build                   # 前后端构建
pnpm lint                    # ESLint
pnpm format                  # Prettier
```

## 归属表（代码放哪儿）

| 区域 | 位置 |
| --- | --- |
| 路由与页面 | `apps/web/src/App.tsx`（路由表）、`apps/web/src/pages/` |
| 应用外壳/侧边栏/顶栏 | `apps/web/src/components/AppShell.tsx`、`BrandLogo.tsx` |
| 简历表单、预览、模板（7 套） | `apps/web/src/components/ResumeForm.tsx`、`ResumePreview.tsx`、`components/templates/*`、`apps/web/src/lib/templates.ts`（目录/筛选） |
| shadcn/ui 组件 | `apps/web/src/components/ui/*`（CLI 生成）|
| 过渡期旧封装 | `apps/web/src/components/ui-legacy.tsx`（只给 ResumeForm 用，新代码直接用 `@/components/ui/*`）|
| 编辑器四标签页（写简历/设计/检查/分享） | `apps/web/src/pages/EditorPage.tsx`、`components/CheckPanel.tsx`（`CheckContent`）|
| AI 优化页 | `apps/web/src/pages/AiOptimizePage.tsx` |
| Dashboard / 实习机会 / 职业规划 / AI 工具 / 个人中心 | `apps/web/src/pages/{DashboardPage,InternshipsPage,CareerPage,AiToolsPage,ProfilePage}.tsx` |
| 前端业务逻辑 | `apps/web/src/lib/`：`ats.ts`（确定性检查规则）、`job-match.ts`（JD 关键词本地匹配）、`completeness.ts`（完成度/Markdown 导出）、`resume.ts`、`api.ts` |
| 设计 Token / 全局样式 / 打印样式 | `apps/web/src/index.css`、`apps/web/DESIGN.md` |
| 后端入口 / 配置 / CORS | `apps/server/src/index.ts`、`config.ts` |
| 后端接口 | `apps/server/src/routes/{auth,resumes,settings,ai}.ts` |
| 后端逻辑 | `apps/server/src/lib/{auth,db,resume,ai}.ts` |
| 后端类型 | `apps/server/src/types.ts` |

## 改数据结构时的顺序

改简历数据结构（新增字段或区块）按这个顺序，每步都要同步：

1. `apps/server/src/types.ts` + `apps/web/src/types/resume.ts`
2. `apps/server/src/lib/resume.ts`：`normalizeResumeData`（给默认值）、`resumeToText`
3. `apps/web/src/lib/resume.ts`：`createEmptyResumeData`、`isEmptyResume`、`applySuggestion`（若有新 section）
4. `apps/web/src/components/ResumeForm.tsx`：表单输入（需要 ATS 定位的加 `id="ats-..."` 锚点）
5. `apps/web/src/components/templates/{shared,ClassicTemplate,TwoColumnTemplate,ModernTemplate}.tsx`
6. `apps/web/src/lib/ats.ts`（如适用）与 `apps/server/src/lib/ai.ts`（提示词 / mock）

完整清单见 `.agents/skills/add-resume-field/SKILL.md`。

## 注意事项

- **前端固定 5173**：`apps/web/vite.config.ts` 里 `server.port: 5173` + `strictPort: true`；后端默认
  `CORS_ORIGIN` 只允许 `http://localhost:5173`（`apps/server/src/config.ts` 的 `FRONTEND_PORT`）。端口被占用时先结束
  旧的 Vite 进程，**不要**把前端改到 5174 或其他端口。
- 后端存储是 `apps/server/data/db.json`，写入通过 `mutateDb` 串行执行；所有写库数据先过 `normalizeResumeData`。
- 打印/导出 PDF 依赖 `#resume-paper`：`index.css` 的 `@media print` 只显示这个元素；所有模板必须渲染在
  `ResumePreview` 的 `#resume-paper` 容器内。
- shadcn/ui 组件由 `pnpm dlx shadcn@latest add <name>` 生成到 `apps/web/src/components/ui/`；`cn` 是 shadcn 官方
  替代 clsx + tailwind-merge 的包，不要另外引入 clsx / tailwind-merge。
- 模板强调色统一用 `components/templates/shared.tsx` 的 `RESUME_ACCENT`（`#6254F5`）。
- 目前没有单元测试框架；改动的验证标准是 `pnpm typecheck` + `pnpm build`，涉及接口时用 curl 做冒烟测试。
- 中文校招简历规范（求职意向、期望城市/薪资/到岗时间、教育背景前置、校园经历、荣誉证书、强动词等）写在
  `.agents/docs/decisions/0006-chinese-campus-resume-conventions.md` 与 ATS / AI 代码中，修改规则时同步更新该决策记录。

## 文档写在哪儿

- **长期有效的决策**：`.agents/docs/decisions/<NNNN>-<topic>.md`，带 `Status:` 行和日期。
- **操作手册**：`.agents/docs/runbooks/`（本地开发、排障）。
- **仓库技能**：`.agents/skills/<name>/SKILL.md`（带 frontmatter 的可复用流程）。
- **设计系统**：`apps/web/DESIGN.md`（品牌色彩、渐变、组件、动效、页面规范）。
- **用户向说明**：根目录 `README.md`。

参考文档索引见 `.agents/docs/README.md`。
