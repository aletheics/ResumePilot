# 新增三套来自 Word 模板的设计模板

Status: accepted (2026-12-15)

用户提供了三份 `.docx` 简历模板，希望作为内置模板加入应用。

## 决定

- 从三份 Word 模板中提取配色与版式，实现为 React 模板组件：
  - `jingpin` 精品蓝灰（参考「个人简历模板-【精品】.docx」）：单栏，蓝灰 `#4E7282` 色块栏目标题 + 金色 `#C19F67` 点缀，基本信息 2 列网格；
    推荐强调色 `#4E7282`。
  - `shenlan` 深蓝商务（参考「简历模板.docx」）：双栏，深蓝 `#002E48` 侧栏（姓名 / 联系方式 / 教育 / 技能 / 荣誉）+ 白底主栏；
    推荐强调色 `#002E48`。
  - `qinglan` 青蓝清新（参考「简历模板(2).docx」）：单栏，青蓝 `#489CA2` 标题 + 浅青信息头与技能标签；
    推荐强调色 `#489CA2`。
- 三套模板都使用 `useResumeAccent()` 跟随简历主题色；`lib/templates.ts` 增加 `suggestedAccent`：
  切换模板时若用户尚未自定义主题色（或仍是上一个模板的推荐色），自动切换到新模板的推荐色。
- 服务端 `ResumeTemplate` / `normalizeTemplate` 与前端 `TemplateId`、`TEMPLATE_LABELS`、`ResumePreview`、`TemplateThumb` 已同步支持。
- 原始 `.docx` 文件只作参考保留在本地，加入 `.gitignore` 不进入仓库。

## 后果

- 模板总数达到 10 套，可按单栏 / 双栏 / ATS 友好筛选与搜索（蓝灰 / 深蓝 / 青蓝等标签）。
- 新增模板沿用 `ResumeAccentContext` 主题色机制，并可在设计面板改色。
