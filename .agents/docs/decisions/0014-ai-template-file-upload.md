# AI 助手支持上传模板文件（图片 / PDF / Word / 文本）

Status: accepted (2026-12-15)

AI 助手此前只支持粘贴文字模板，用户手头往往是图片、PDF 或 Word 格式的简历模板。

## 决定

- 新增后端 `POST /api/ai/template-parse`（`lib/template-file.ts`）：
  - 图片（PNG/JPG/WebP/GIF/BMP）：返回 data URL，交给支持视觉的大模型（GPT-4o / qwen-vl / GLM-4V 等）读取。
  - PDF：使用 `pdfjs-dist` 提取前 12 页文字；无文字（扫描件）时提示改为上传图片。
  - Word：使用 `mammoth` 提取 `.docx` 文本；旧版 `.doc` 提示另存为 `.docx` / PDF / 图片。
  - 文本类（TXT/MD/JSON/CSV/HTML）：直接读取，统一截取前 6000 字。
  - 限制单文件 10MB；`express.json` 限制提升到 15MB 以容纳图片 base64。
- `/api/ai/assistant` 新增接收 `templateText` 与 `templateImage`：
  - 有图片模板且配置了模型时，使用 OpenAI 兼容的多模态消息（text + image_url）让模型读取图片并参考其结构 / 措辞改写简历，不编造事实；
  - 模型不支持视觉时错误回退到本地规则并提示更换模型或粘贴文字；
  - 参考模板 / 图片都会在系统提示中强调「参考结构格式但不编造」。
- 前端 `AssistantPanel` 新增「上传模板文件」按钮：读取文件 → 调用解析接口 → 文本模板填入可编辑的参考模板框，图片模板显示缩略图预览与文件名，可一键移除。

## 后果

- 用户可以直接上传截图 / 图片、PDF、Word 模板让 AI 按模板修改简历。
- 本地规则模式（无 API Key）无法 OCR 图片，会明确提示用户配置视觉模型或粘贴文字。
