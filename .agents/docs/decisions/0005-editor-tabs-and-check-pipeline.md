# 编辑器四标签页 + 本地确定性检查管线

Status: accepted (2026-12-15)

参照 Reactive Resume v6 的 Write / Design / Check / Share 结构，编辑器从「表单 + 预览 + 顶部按钮」改成四标签页，
并把检查能力做成纯前端确定性规则，不依赖网络或 AI。

## 决定

- `EditorPage` 四标签页（`?` 状态保存在组件 state，不写 URL）：
  - **写简历**：左侧 `ResumeForm`，右侧 `ResumePreview` 实时 A4 预览。
  - **设计**：模板画廊（`lib/templates.ts` 的 `TEMPLATE_CATALOG` / `TemplateThumb`），支持「全部 / 单栏 / 双栏 / ATS 友好」筛选与关键词搜索（校招、学术、双栏等中文场景标签），切换即 `PUT /api/resumes/:id { template }`。
  - **检查**：`CheckContent`（原 `CheckPanel` 抽屉改造而来），包含「问题」与「岗位匹配」两个子 Tab。
  - **分享**：导出 PDF（`window.print()` + `#resume-paper` 打印样式）、下载 Markdown / JSON、复制 Markdown。
- `src/lib/ats.ts`：纯函数 `checkResume(data) → AtsReport`（findings / counts / score / categories）。规则的
  `path` 对应表单锚点 `#ats-<path 点号换短横>`，「去修改」切回写简历并滚动聚焦。
- 模板元数据在 `apps/web/src/lib/templates.ts` 的 `TEMPLATE_CATALOG`（名称、描述、标签、列数、ATS 友好），模板组件在 `components/templates/`，必须渲染在 `#resume-paper` 内。
- 原 `CheckPanel` 抽屉被 `CheckContent` 替代，不再保留抽屉入口。

## 后果

- 新增 ATS 规则要给 `path`，并在 `ResumeForm` 里加对应 `ats-*` 锚点；规则只在纯函数中实现，不调用后端。
- 新增标签页需要同时考虑桌面顶部 Tabs 与移动端第二行 Tabs（共用 `modeTabs`）。
- 打印样式只显示 `#resume-paper`，编辑器其他 UI 自动隐藏；改预览结构时不能改这个 id。
