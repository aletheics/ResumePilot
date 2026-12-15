# ResumePilot · AI 简历优化助手

面向中国大学生校招/实习场景的简历编辑器与 AI 优化工具。

## 功能

- **登录与注册**：`/login` 与 `/register` 双模式认证页，含丝带主视觉、登录/注册切换、字段校验、密码显隐、记住登录状态、忘记密码说明、第三方登录提示、用户协议与隐私政策弹窗；注册支持密码强度提示与错误摘要。
- **登录后工作台**：按品牌设计稿实现的圆角应用画框与侧边导航；首页包含开始制作简历、简历完成度环、AI 优化入口、实习准备、基于真实记录的近 7 天职业成长图、热门机会详情弹窗与品牌海报；顶栏提供岗位搜索、通知面板和账号菜单。
- **简历编辑器**：左侧表单编辑，右侧 A4 实时预览；支持基本信息、教育背景、实习/工作经历、项目经历、校园经历、荣誉奖项 / 证书、技能标签。
- **11 套模板 + 自定义主题色 + 免冠照**：经典单栏、校招清爽、左右分栏、现代细线、商务稳健、学术论文、黑白公文、精品蓝灰、深蓝商务、青蓝清新、绛紫侧栏；每份简历可上传个人照片（免冠照），所有模板都会在合适位置展示；支持按单栏/双栏/ATS 友好筛选与关键词搜索（校招、学术、金融、国企等场景标签）；每份简历可在「设计」里从 8 种预设主题色（青绿 / 海蓝 / 天青 / 珊瑚 / 玫瑰 / 琥珀 / 森绿 / 墨黑）选择或自定义取色，用于求职意向、栏目标题、分隔线与要点圆点；均遵循 A4 纸面规格；右上角「导出」支持导出 PDF（A4 单页）、Word（.docx，可继续编辑）以及高清 PNG / JPG 图片。
- **检查（Check）**：纯前端确定性 ATS 规则检查（不联网、不调用 AI），结合中文校招简历与智联招聘、BOSS 直聘的常见规范：
  - 联系方式、11 位手机号格式、求职意向、期望城市
  - 教育背景、毕业时间、时间顺序
  - 要点是否为空、是否量化、是否使用「负责 / 参与」等弱动词
  - 校园经历、荣誉奖项、技能标签
- **岗位匹配**：粘贴 JD 后在本地做关键词覆盖分析，展示已覆盖 / 未体现关键词与覆盖率。
- **AI 优化**：支持 DeepSeek、通义千问、Kimi、智谱 GLM、MiniMax、豆包/火山方舟、OpenAI 及任意 OpenAI 兼容接口的一键预设；支持输入或从接口获取模型列表、测试连接，得到匹配度评分、关键词缺口与逐条改写建议，可对比原文、查看原因并一键应用到简历；未配置 Key 时使用本地规则兜底。
- **预览手动编辑**：编辑器右侧预览可切换为「手动编辑预览」模式，直接在 A4 纸面上修改基本信息、自我评价、教育 / 实习 / 项目 / 校园经历、荣誉证书与技能标签，并可用垃圾桶按钮删除 AI 改错或不需要的内容（左侧表单实时同步）。
- **AI 改简历助手**：在编辑器「AI 助手」标签页用一句话提出修改要求（如「把实习经历写得更量化」），支持三种模式：**直接改**（AI 自主修改并保存）、**询问式**（AI 先反问确认细节，再根据回答修改）、**只建议**（只列出改写建议由你决定是否应用）；可选粘贴文字参考模板 / 格式要求，或上传模板文件（图片 PNG/JPG/WebP、PDF、Word .docx、TXT/MD/JSON/CSV），AI 读取后按模板改写；应用建议时按 id 或原文自动定位条目。
- **多版本管理**：每个岗位保存一个版本，支持复制、移入回收站、恢复与彻底删除；删除的简历可在「回收站」找回。
- **投递管理**：记录每份投递的公司、岗位、阶段（想投 / 已投递 / 笔试筛选 / 面试 / Offer / 已结束）、JD 与关联简历，支持看板式查看与编辑。
- **求职信**：新建求职信并填写公司与岗位，可让 AI 基于所选简历与 JD 起草中文求职信正文，支持编辑、复制与删除。
- **命令面板**：`Ctrl / Cmd + K` 快速跳转页面、搜索简历或新建简历。
- **实习机会实时岗位**：后端 `/api/opportunities` 聚合国家大学生就业服务平台（24365）公开岗位接口（含智联招聘、国聘、高校就业网等渠道同步岗位，10 分钟缓存、去重、来源与原文链接保留，失败时回退示例数据）；页面支持「BOSS直聘 / 智联招聘 / 实习僧 / 24365」官方搜索跳转；可通过 `OPPORTUNITY_FEED_URLS` 环境变量追加自有/授权的 JSON 岗位源。
- **8 套整体配色**：右上角账号菜单「主题配色」可切换青绿 / 海蓝 / 天青 / 珊瑚 / 玫瑰 / 琥珀 / 森绿 / 墨黑 8 套配色，按钮、导航、背景、图表与首页「去更大的世界发光吧」海报同步变化；同时支持深色 / 浅色模式与键盘快捷键；简历管理支持导入编辑器导出的 JSON 简历。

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

### Supabase 云数据库（部署用）

后端支持三种存储后端，按以下优先级自动选择（都不配置时用本地 `db.json`，本地开发无需任何设置）：

1. **Supabase Postgres（推荐）**：配置 `DATABASE_URL`（Supabase 项目 Settings → Database → Connection string，URI 格式）。启动时自动建表（`resumepilot_users / resumepilot_resumes / resumepilot_ai_settings / resumepilot_applications / resumepilot_cover_letters`），首次为空且本地有 `apps/server/data/db.json` 时会自动把本地数据迁移上去。
2. **Supabase REST**：只配置 `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` 时使用，数据存于 `resumepilot_state` 单表（jsonb）；需先在 Supabase SQL Editor 执行 `apps/server/supabase/schema.sql`（可按需改 `SUPABASE_STATE_TABLE`）。
3. **本地 JSON 文件**：默认 `apps/server/data/db.json`。

`SUPABASE_*` 变量只配置在后端部署环境，**不要**加 `VITE_` 前缀或写进前端，避免密钥泄露；连接 `/api/health` 可查看当前 `storage` 后端。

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
