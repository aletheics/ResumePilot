# AI 优化支持多家大模型与模型选择

Status: accepted (2026-12-15)

早期 AI 优化页只支持手填 Base URL 与模型名，普通用户不清楚各家接口地址，也不确定模型是否可用。

## 决定

- 前端 `AiOptimizePage` 内置常见厂商的 OpenAI 兼容预设：DeepSeek、通义千问、智谱 GLM、Kimi、
  MiniMax、豆包/火山方舟、OpenAI，以及「自定义接口」（支持 Ollama / OneAPI / vLLM 等）。
- 模型设置改为 Dialog：厂商预设卡片 + Base URL + 模型输入（带 datalist 下拉与常用模型快捷标签）+
  API Key + 「测试连接」+「从接口获取模型列表」。
- 新增后端接口：
  - `POST /api/settings/ai/models`：按填写的 Base URL / API Key（或已保存配置）请求 `/models`，兼容
    `data[].id`、`models[].name` 等返回格式。
  - `POST /api/settings/ai/test`：发送极短对话请求验证模型可用，返回回复片段或具体失败原因。
- 服务端 `lib/ai.ts` 抽出 `requestChatCompletion`：自动兼容 `baseUrl` 是否带 `/chat/completions`；
  部分模型不支持 `response_format` / `temperature` 时自动降级重试一次；JSON 解析兼容 markdown 代码块与
  前后夹杂说明文字。AI 分析 / AI 助手 / 求职信都走同一套调用。
- `AnalyzeResult` 增加可选 `model` 字段，用于在结果中显示实际使用的模型。
- 交互优化：JD 内容按简历保存在本地、显示字数提示、结果支持「重新分析」、未配置模型时给出明确引导卡片。

## 后果

- 只要厂商提供 OpenAI 兼容的 `/chat/completions`，即可通过预设或自定义接口使用。
- 模型列表以厂商实际返回为准，预设模型名仅作为提示，可手动修改。
- API Key 仍只保存在服务端；模型列表 / 测试接口不会把已保存的 Key 返回给前端。
