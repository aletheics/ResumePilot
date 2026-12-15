---
name: add-resume-field
description: 给 ResumePilot 的简历数据新增字段或区块（section）的完整流程。用于给 ResumeData 加字段、加模块（如校园经历、荣誉证书、项目链接等），保证服务端归一化、前端类型、表单、三套模板、ATS 规则和 AI 提示词全部同步，旧 db.json 仍可用。
---

# 新增简历字段 / 区块

按 `AGENTS.md` 的顺序改，每一步都不能漏。先读 `AGENTS.md`、`CODING_STANDARDS.md` 和 `.agents/docs/decisions/0006-chinese-campus-resume-conventions.md`。

## 1. 类型（两边同步）

- `apps/server/src/types.ts`
- `apps/web/src/types/resume.ts`

字段名保持一致。新增区块（数组）时同时定义条目接口（参考 `CampusItem`），并在 `ResumeData` 里加数组/标量。
若该区块希望 AI 能给出建议，把名字加进两边的 `SuggestionSection` 联合类型和 web 的 `SECTION_LABELS`。

## 2. 服务端归一化与文本

`apps/server/src/lib/resume.ts`：

- `createDefaultResumeData()`：给出默认值（空字符串、`[]`）。
- `normalizeResumeData(input)`：用 `asString` / `asStringArray` / `asArray` 读取并生成 id（`createId('前缀')`），
  保证旧数据缺字段时有默认值。
- `resumeToText(data)`：把新字段拼进纯文本，供 AI 和关键词匹配使用。

## 3. 前端工具函数

`apps/web/src/lib/resume.ts`：

- `createEmptyResumeData()`：补默认值。
- 区块需要 `newXxx()` 工厂函数（`newId` 生成 id）。
- `isEmptyResume(data)`：把新字段/区块计入。
- `applySuggestion(data, suggestion)`：若支持 AI 建议，加对应 `case`，定位不到条目返回 `null`。

## 4. 表单

`apps/web/src/components/ResumeForm.tsx`：

- 用现有 `TextField` / `TextAreaField` 或 shadcn `Input` / `Textarea`；动态列表参考现有经历区块。
- 需要 ATS「去修改」定位的字段/条目加 `id="ats-<path 点号换短横>"`，条目容器加 `tabIndex={-1}` 和 `scroll-mt-24`。

## 5. 模板（全部 `components/templates/*` 都要检查）

- `apps/web/src/components/templates/shared.tsx`：`contactList` / `intentList` / `hasContent`。
- `ClassicTemplate.tsx`、`TwoColumnTemplate.tsx`、`ModernTemplate.tsx`：在合适的位置渲染新区块；强调色用
  `RESUME_ACCENT`，纸面内部只用黑白灰。

## 6. ATS 与 AI

- `apps/web/src/lib/ats.ts`：按需加规则，记得在 `RULE_META`、`AtsRuleCode`、`categories` 初始化里同步；pure frontend，
  不调网络。规则 `path` 要和表单锚点一致。
- `apps/server/src/lib/ai.ts`：系统提示词里的 section 枚举、JSON 示例；`SECTION_VALUES` 若新增 section 要更新；
  `buildMockAnalysis` 可补一条对应建议。

## 7. 其他读取数据的地方

- `apps/web/src/lib/job-match.ts` 的 `resumePlainText`（如果字段里有关键词）。
- `apps/web/src/lib/completeness.ts` 的 `resumeCompletion` / `resumeToMarkdown`。
- 搜索 `data.` 和旧字段名，确认没有漏掉的地方。

## 8. 验证

```sh
pnpm typecheck
pnpm build
```

改了服务端时用临时 DB 起服务冒烟：`DB_FILE=/tmp/x.json PORT=4011 node apps/server/dist/index.js`，curl 创建/更新/读取
一份含新字段的简历，确认旧记录（缺字段）也能正常读取。完成后结束进程、清理临时文件。

最后在 `.agents/docs/decisions/0006-chinese-campus-resume-conventions.md`（或相应决策记录）中补充字段说明。
