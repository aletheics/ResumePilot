# 求职信、深色主题、快捷键与 JSON 导入

Status: accepted (2026-12-15)

继续参照 Reactive Resume 的 `features/letters`、`features/theme`、`features/keyboard-shortcuts`、`features/documents/import`
补齐剩余的用户向功能。

## 决定

- **求职信**：`db.coverLetters` 存储 `CoverLetterRecord { id, userId, title, company, role, content }`；
  `/api/letters` 提供 CRUD；`POST /api/ai/cover-letter` 根据所选简历 + 公司 / 岗位 / JD 起草正文
  （已配置 API Key 走 OpenAI 兼容接口，否则使用 `buildMockCoverLetter` 模板，只引用简历中的真实信息）。
  前端新增 `/letters` 页面与侧边栏入口，支持新建 / 编辑 / 复制正文 / 删除和「AI 生成求职信」。
- **深色主题**：`lib/theme.ts` 的 `useTheme` 在 AppShell、EditorPage、AiOptimizePage 中应用 `html.dark`，
  登录页固定浅色；`index.css` 的 `.dark` 增加自定义品牌 token 与渐变覆盖。
  切换入口在右上角账号菜单（UserMenu）。
- **键盘快捷键**：用户菜单增加「键盘快捷键」弹窗 `ShortcutsDialog`，列出命令面板、保存、方向键、Esc 等快捷键。
- **JSON 导入**：简历管理页新增「导入 JSON」，读取编辑器「分享」中下载的 JSON 简历文件并创建新简历。
- 修复输入类组件在深色模式下写死 `bg-white` 的问题，统一改用 `bg-card`。

## 后果

- `db.json` 增加 `coverLetters` 数组，`lib/db.ts` 对旧文件缺失字段做默认值兼容。
- 新增路由 `/letters` 与侧边栏「求职信」。
- 主题偏好保存在 `localStorage['resumepilot.theme']`，只影响登录后的应用外壳与独立编辑页。
