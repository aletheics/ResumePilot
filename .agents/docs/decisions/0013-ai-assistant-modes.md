# AI 助手三种模式与建议定位修复

Status: accepted (2026-12-15)

用户反馈 AI 助手偶尔提示「该建议对应的简历条目已不存在」，且希望区分直接改、询问式、只建议三种交互方式，并支持按自己提供的模板改写。

## 决定

- **稳健定位**：`applySuggestion`（前端）与 `resolveSuggestionTargets`（后端）在 `targetId` 缺失或失效时，按原文内容匹配对应经历/项目/校园条目及 highlights 下标；若仅有一条经历/项目也会回退到第一条，避免模型漏掉 id 导致无法应用。
- **三种模式**（`POST /api/ai/assistant` 的 `mode` 参数）：
  - `auto`：直接改。生成 suggestions 后前端逐条应用并保存，只展示已修改结果。
  - `ask`：询问式。第一轮返回 `questions`（不返回 suggestions），用户填写回答后第二轮带 `answers` 再生成 suggestions 并自动应用保存。
  - `suggest`：只建议。只返回 suggestions，由用户逐条「应用」或「全部应用」。
- **参考模板**：请求新增可选 `templateText`，提示词要求参考用户提供的模板结构 / 措辞 / 格式改写，但不得编造真实经历与数据；mock 模式也会在回复中说明。
- `AssistantResult` 增加可选 `questions?: string[]`；前端 `AssistantPanel` 增加模式切换、参考模板折叠输入、问答区。
- 本地 mock 也实现三种模式（ask 会给出 2-3 个澄清问题）。

## 后果

- 默认进入「直接改」模式，比赛演示时 AI 可自主按指令修改并保存简历；需要更谨慎时可切到「询问式」或「只建议」。
- 应用建议失败的提示仅在确实没有任何可匹配简历条目时出现。
