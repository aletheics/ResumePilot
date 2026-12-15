# ResumePilot · AI 简历优化助手

面向中国大学生校招/实习场景的简历编辑器与 AI 优化工具。

## 功能

- **登录与注册**：`/login` 与 `/register` 双模式认证页，含丝带主视觉、登录/注册切换、字段校验、密码显隐、记住登录状态、忘记密码说明、第三方登录提示、用户协议与隐私政策弹窗；注册支持密码强度提示与错误摘要。
- **登录后工作台**：按品牌设计稿实现的圆角应用画框与侧边导航；首页包含开始制作简历、简历完成度环、AI 优化入口、实习准备、基于真实记录的近 7 天职业成长图、热门机会详情弹窗与品牌海报；顶栏提供岗位搜索、通知面板和账号菜单。
- **简历编辑器**：左侧表单编辑，右侧 A4 实时预览；支持基本信息、教育背景、实习/工作经历、项目经历、校园经历、荣誉奖项 / 证书、技能标签。
- **7 套模板**：经典单栏、校招清爽、左右分栏、现代细线、商务稳健、学术论文、黑白公文，支持按单栏/双栏/ATS 友好筛选与关键词搜索（校招、学术、金融、国企等场景标签），均遵循 A4 纸面规格，支持浏览器打印 / 导出 PDF。
- **检查（Check）**：纯前端确定性 ATS 规则检查（不联网、不调用 AI），结合中文校招简历与智联招聘、BOSS 直聘的常见规范：
  - 联系方式、11 位手机号格式、求职意向、期望城市
  - 教育背景、毕业时间、时间顺序
  - 要点是否为空、是否量化、是否使用「负责 / 参与」等弱动词
  - 校园经历、荣誉奖项、技能标签
- **岗位匹配**：粘贴 JD 后在本地做关键词覆盖分析，展示已覆盖 / 未体现关键词与覆盖率。
- **AI 优化**：配置任意 OpenAI 兼容接口（支持 DeepSeek、通义千问等），得到匹配度评分、关键词缺口与逐条改写建议，可对比原文、查看原因并一键应用到简历；未配置 Key 时使用本地规则兜底。
- **多版本管理**：每个岗位保存一个版本，支持复制、删除与自动保存。

## 技术栈

- 前端：React 18 + Vite + TypeScript + Tailwind CSS v4 + shadcn/ui
- 后端：Express + TypeScript，数据存储在本地 JSON 文件
- 包管理：pnpm workspace（`apps/web`、`apps/server`）

## 本地运行

```bash
pnpm install
pnpm dev
```

- 前端：http://localhost:5173
- 后端：http://localhost:4000

## 环境变量

后端（`apps/server/.env.example`）：

```
PORT=4000
CORS_ORIGIN=http://localhost:5173
JWT_SECRET=resumepilot-dev-secret
```

前端（`apps/web/.env.example`）：默认通过 Vite 代理访问 `/api`，部署时可设置 `VITE_API_BASE_URL`。

AI 接口配置在应用内「AI 设置」中填写 Base URL、模型名与 API Key。

## 开发约定

- `AGENTS.md`：给编码 Agent 的硬性规则、命令、归属表和注意事项
- `CODING_STANDARDS.md`：改动评审规则
- `apps/web/DESIGN.md`：品牌设计系统与 UI 约束
- `.agents/docs/`：决策记录、操作手册；`.agents/skills/`：可复用流程（如新增简历字段）

## 目录结构

```
apps/
  web/      前端应用
    src/
      components/   表单、预览、模板、检查面板
      lib/          ATS 规则、JD 关键词匹配、简历工具
      pages/        简历列表、编辑器、AI 优化、登录
  server/   后端 API（认证、简历、AI 设置、AI 分析）
```
