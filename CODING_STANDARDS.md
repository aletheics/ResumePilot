# Coding standards

ResumePilot 的改动评审规则。机械性的检查交给工具（`pnpm typecheck`、`pnpm build`），下面这些需要评审判断。
每条规则都应用于 diff，违反时指出文件与行号。

## 数据与兼容性

- **前后端类型同步**：`apps/server/src/types.ts` 与 `apps/web/src/types/resume.ts` 是两份拷贝，任何字段/类型变更
  两边同时改，名称和可选性保持一致。
- **旧数据可用**：`apps/server/data/db.json` 里可能存有旧结构。新增字段必须在 `normalizeResumeData` 中给出默认值；
  不得删除或重命名已持久化的字段（如 `template`、`basics.summary`），如需弃用要保留读取兼容。
- **路由兼容**：`PUT /api/resumes/:id` 只更新请求里出现的字段；新增可更新字段时保持「未传就不动」的语义。
- **模板切换**：`template` 只允许 `classic | two-column | modern`，统一走 `normalizeTemplate`，非法值回落 `classic`。

## 归属与安全

- 代码放在根 `AGENTS.md` 归属表对应的位置。页面专属 UI 留在 `pages/` 或 `components/`，通用原子组件才放进
  `components/ui/`。
- 所有 `/api/resumes`、`/api/settings`、`/api/ai` 路由使用 `requireAuth`，且读写都必须校验 `userId === req.userId`
  （包括嵌套资源 id），不能只按 id 查询。
- AI 配置（baseUrl / model / apiKey）只存服务端 `db.json`，接口返回时只给 `hasApiKey` 和脱敏 preview，不回传明文
  apiKey。
- 源码、日志、fixture、提交里不得出现真实 API Key、JWT 密钥或个人简历数据。
- `JWT_SECRET`、`CORS_ORIGIN` 在生产环境必须显式配置，不能依赖默认值。

## 用户可见文案

- 全部用中文；语气面向大学生，简短、具体。
- 错误信息给出下一步：「保存失败，请检查后端是否启动」而不是「保存失败」；避免「Oops」「Something went wrong」
  「操作成功」这类空泛表达。
- 按钮用动词，含义明确（「开始制作简历」「导出 PDF」「去修改」），图标按钮必须有 `aria-label`。
- 不要用 Emoji 替代功能图标（品牌文件 `icon.png` 除外）。

## UI 与设计系统

- 颜色、圆角、间距、动效只用 `apps/web/DESIGN.md` 中的 Token；不新增品牌主色，不写死十六进制颜色（模板简历纸面
  内部的黑白灰与 `RESUME_ACCENT` 除外）。
- 组件优先用 `@/components/ui/*`（shadcn/ui）；新组件先组合现有组件，不重复造 Button/Input/Card。
- 图标统一 `lucide-react`，功能图标默认 18–20px、线性风格。
- 必须支持 `prefers-reduced-motion`（全局已处理，新加的动画不要绕过 CSS 过渡）。
- 移动端要可用：新增页面须在 375px 宽度下不横向溢出；侧边栏在 `lg` 以下走抽屉。

## 中文校招规则（ATS / AI）

- `apps/web/src/lib/ats.ts` 的规则是**确定性、纯前端**的，不能调用后端或模型；新规则要能给出 `path` 让「去修改」定位。
- 规则文案参考智联招聘、BOSS 直聘公开的简历建议，但不照抄其文案；不要加入性别/年龄/照片等歧视性或非必要要求。
- AI 提示词里不得要求编造经历、数字或技能；`rewritten` 必须基于原文事实。
- 修改提示词、规则或字段时，同步更新 `.agents/docs/decisions/0006-chinese-campus-resume-conventions.md`。

## 变更的形态

- 修根因：在共享函数里修（例如 `normalizeResumeData`、`applySuggestion`），不要在单个调用点打补丁。
- 不做投机性抽象：没有单一实现的接口、没人用到的选项、未使用的导出不要加。
- React 组件的 props 用命名的类型（`type FooProps = {...}`）或已有导出的接口。
- 模板相关改动要检查全部模板（Classic / Campus / TwoColumn / Modern / Business / Academic / Mono）都渲染正确；新增模板要同步 `TemplateId`、服务端 `normalizeTemplate`、`ResumePreview` 与 `lib/templates.ts` 目录。
- 涉及新增依赖时优先用 pnpm 在对应 workspace 安装（`pnpm --filter @resumepilot/web add ...`），不要改 lockfile 手写。
- 描述行为变化的文档在同一次改动里更新：用户向的改 `README.md`，Agent 流程和路径改 `AGENTS.md` / `.agents/`。

## 验证

- 提交前：`pnpm typecheck` 与 `pnpm build` 通过。
- 改了服务端接口：用临时 DB（`DB_FILE=/tmp/xxx.json PORT=4011 node dist/index.js`）做一次 curl 冒烟测试，测完结束进程。
- 改了前端路由/页面：至少确认 Vite 构建通过；能启动 dev server 时手动点一遍核心路径。
- 不要为了让检查通过而删除或跳过既有功能。
