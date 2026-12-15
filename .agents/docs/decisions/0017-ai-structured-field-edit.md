# AI 助手支持修改基本字段，以及手动修改与撤销

Status: accepted (2026-12-15)

用户让 AI 把「到岗时间」改为 1 年时，AI 把「实习 1 年」写进自我评价，而没有修改 `basics.availability`。

## 决定

- **结构化字段修改**：
  - `ASSISTANT_PROMPT` 明确要求：当用户修改到岗时间 / 期望城市 / 期望薪资 / 求职意向 / 联系方式 / 姓名 / 性别 / 现居城市 / GitHub / 个人网站时，
    `section` 用 `basics`，`field` 填对应字段名（`availability`、`expectedCity`、`expectedSalary`、`jobTitle`、`phone`、`email`、`wechat`、`city`、`name`、`gender`、`github`、`website`），
    `original` 为当前值、`rewritten` 为新值，禁止把这些修改写进 `summary`。
  - 本地 mock `buildMockRewrite` 增加 `BASIC_FIELD_RULES` 与 `extractAssignedValue`（匹配「改为 / 改成 / 修改为 / 更新为 / 换成 / 设为 / 设置为 / 写为 / 填为 / 变更为」），
    识别到字段修改需求时只返回对应字段的 suggestion，不再误改自我评价。
  - 前端 `applySuggestion` 的 `basics` 分支按 `suggestion.field` 写入 `next.basics[field]`，字段缺失/非法时回退 `summary`。
  - AI 助手建议标签显示为「基本信息 · 到岗时间」等具体字段名。
- **实时编辑与手动修改**：
  - 采用现有的「左侧表单 + 右侧实时预览」结构化编辑，而不是另起 Word 富文本编辑器（结构化数据可直接用于 ATS 检查、模板切换、AI 改简历与打印导出）。
  - AI「直接改」应用后立即更新表单与预览并保存；新增「撤销本次修改」按钮恢复 AI 修改前的简历。
  - AI 助手面板新增「手动修改」快捷区：可直接改求职意向、到岗时间、期望城市、期望薪资、自我评价并保存，与 AI 修改共用同一份数据。

## 补充（2026-12-15）

- 结构化字段识别从 mock 抽离为 `detectStructuredChanges`，在 `/api/ai/assistant` 中**无论是否配置大模型**都会先执行，
  并与模型返回的建议合并（过滤模型对同一字段的冲突建议），保证「直接改」模式下用户的明确要求能落到正确字段。
- 支持更多说法：`改为 / 改成 / 改到 / 修改为 / 修改成 / 更新为 / 更新成 / 换成 / 换为 / 设为 / 设置为 / 调整为 / 调整成 / 更改为 / 更改成 / 变成 / 变为 / 写成 / 写为 / 填为 / 填成 / 变更为`，以及 `到岗时间：3个月` 这类无动词写法；过滤疑问句。
- 支持「清空 / 删除自我评价」：`coerceSuggestion` 允许 `basics.summary` 的 `rewritten` 为空字符串；前后端都对 `basics.field` 做中英文别名归一化（如 `到岗时间` → `availability`）。
- 前端 `applySuggestion` 遇到无法识别的字段名时不再默认写入 `summary`，而是按 `original` 匹配对应字段，匹配不到则拒绝应用。

## 后果

- 修改「到岗时间」等字段会真正改到基本信息字段，而不是只改一段文字。
- 人手动修改、AI 自动修改、撤销三种操作保持一致的数据流。
