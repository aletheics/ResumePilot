# AI 优化走 OpenAI 兼容接口，未配置时本地兜底

Status: accepted (2026-12-10)

目标用户是学生，不可能要求每人都有某一家大模型的 Key；演示和评审也需要零配置可用。

## 决定

- 后端 `apps/server/src/routes/ai.ts`：`POST /api/ai/analyze` 接收 `{ resume, jd }`。
- 配置存在 `db.json` 的 `aiSettings`（`baseUrl`、`model`、`apiKey`），通过 `PUT /api/settings/ai` 保存；
  `GET /api/settings/ai` 只返回 `hasApiKey` 和脱敏 `apiKeyPreview`，不回传明文 Key。
- 调用方式：向 `${baseUrl}/chat/completions` 发 OpenAI 兼容请求，要求严格 JSON 输出；解析失败尝试剥离
  markdown 代码块，仍失败则退回本地规则。
- 未配置 Key 或调用失败时使用 `buildMockAnalysis(data, jd)`，返回 `provider: 'mock'` 和 `notice` 说明原因。
- 返回结构 `AnalyzeResult { analysis, provider, notice? }`，前端统一展示，不区分来源的展示样式。

## 后果

- 不引入官方 SDK，不绑定特定模型厂商（DeepSeek、通义千问、智谱等只要兼容即可）。
- 提示词 / 解析逻辑变更后，用 `provider: mock` 的请求做冒烟测试。
- 永远不能把 API Key 写入日志、提交或返回给前端。
