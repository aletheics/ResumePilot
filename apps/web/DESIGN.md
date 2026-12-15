# ResumePilot 设计系统（apps/web）

> 品牌定位：面向中国大学生的 AI 职业成长平台
> 品牌主张：去更大的世界发光吧。
> English Slogan: Make Your Next Move Matter.
> 风格：Young · Creative · Friendly · Modern · Professional
> 主题：Light Theme（暗色 token 仅作兜底，不是默认主题）

所有新增页面和组件必须遵循本文件。颜色、圆角、间距、交互规则全站一致。

## 1. 品牌色彩

Token 定义在 `src/index.css` 的 `:root` 和 `@theme` 中。**不要写死新的品牌色**。

### Primary

| Token | HEX | 用途 |
| --- | --- | --- |
| `--primary` | `#0E9F8E` | 品牌主色、主要按钮、选中状态、Focus 环 |
| `--color-brand-hover` | `#0B8577` | Primary 按钮 Hover |
| `--accent`（Primary Light） | `#DFF5F1` | 浅青绿背景：选中导航项、标签、AI 识别色 |
| `--color-brand-soft`（Primary Soft） | `#EEF9F7` | 柔和背景：提示条、已应用项 |
| `--color-violet-2`（Secondary） | `#5CC9BB` | 辅助紫：图表、次级强调 |
| `--color-violet-deep`（Secondary Deep） | `#0A7C70` | 强调区域 |

### Accent

| Token | HEX | 用途 |
| --- | --- | --- |
| `--color-mint` / `--color-mint-light` | `#7EE0D2` / `#E6F8F4` | 成长、成功、积极状态 |
| `--color-peach` / `--color-peach-light` | `#FF8E72` / `#FFF0EA` | 温暖强调、活动提示 |
| `--color-sky` | `#A9C8FF` | 辅助视觉、信息提示 |

原则：青绿色承担主要交互，薄荷绿表达积极成长，珊瑚橙少量强调，天蓝辅助信息；不要让多种强调色同时争夺焦点。
成功提示的薄荷色文字用 `#2E9A86`，警告文字用 `#C96A52`，错误用 `#D93A3F`（与 `--destructive` 同色系）。

### Neutral

| Token | HEX | 用途 |
| --- | --- | --- |
| `--background` | `#F5FAF9` | 全局页面背景 |
| `--card` | `#FFFFFF` | 卡片、弹窗 |
| `--secondary` / `--muted` | `#F2F2FA` | 次级容器 |
| `--border` / `--input` | `#EAEAF2` | 分割线、边框 |
| `--foreground` | `#1D2E2C` | 标题、主要内容 |
| `--muted-foreground` | `#6B6D86` | 描述、辅助信息（保证在白色与浅青绿底上 ≥ 4.5:1） |
| 占位文字 | `#8FA3A1` | placeholder |
| Disabled | `#CFDEDB` | 禁用状态 |

避免纯黑大面积使用，避免大面积灰色背景导致沉闷。

### 工作台外壳与语义色（由品牌色派生）

| Token | HEX | 用途 |
| --- | --- | --- |
| `--color-shell` | `#EFEFFC` | 登录后外壳画布背景 |
| `--color-dash` | `#F5F4FE` | 工作台主面板背景 |
| `--color-ink` | `#1E1F3D` | 强调标题文字 |
| `--color-coral` | `#FF8B78` | AI 星芒等暖色点缀 |
| `--color-success` | `#2E9A86` | 成长正向提示文字 |
| `--color-warning` | `#C96A52` | 回落 / 提醒文字 |

### 登录 / 注册页专用中性色

| Token | HEX | 用途 |
| --- | --- | --- |
| `--color-auth-ink` | `#565B82` | 左侧英文 / 中文品牌口号文字 |
| `--color-field` | `#D4D4EA` | 登录注册输入框边框 |
| `--color-placeholder` | `#8E91AC` | 登录注册输入框占位文字 |

## 2. 渐变（克制使用）

定义在 `:root`，工具类：`.bg-gradient-brand` / `.bg-gradient-growth` / `.bg-gradient-warm` / `.bg-gradient-hero` /
`.bg-gradient-cta` / `.bg-auth-canvas` / `.text-gradient-brand`。

```css
--gradient-brand: linear-gradient(135deg, #0E9F8E 0%, #5CC9BB 45%, #A9C8FF 100%);
--gradient-growth: linear-gradient(135deg, #7EE0D2 0%, #A9C8FF 100%);
--gradient-warm: linear-gradient(135deg, #FF8E72 0%, #FFD2C5 100%);
--gradient-hero: linear-gradient(135deg, #F1EEFF 0%, #F5FAF9 55%, #EAF7FA 100%);
--gradient-cta: linear-gradient(180deg, #6F61F7 0%, #5B4CF2 100%);
--gradient-auth: 浅青绿 / 天蓝 / 暖桃多层径向渐变 + 斜向底色（登录注册页画布）；
```

允许位置：首页 Hero、AI 功能重点卡片、品牌 Logo 背景、登录注册页画布、主 CTA 与选中态、少量重点数据可视化、空状态插画、头像底色。
禁止：所有按钮都用渐变、每张卡片都用渐变、彩虹渐变、高饱和霓虹、渐变作为正文文字背景。

## 3. Logo 与品牌图标

- 图标文件：`public/icon.png`（品牌三色交织丝带），组件 `src/components/BrandLogo.tsx`，favicon 同一文件。
- 登录 / 注册页使用去除白底的透明丝带 `public/auth/ribbon-mark.png`（由 `public/icon.png` 派生，不改变图形），通过 `<BrandLogo mark="ribbon" />` 调用；其他位置保持原图标。
- 不得重新设计或替换成别的图标风格；不拉伸、不压缩；周围保留留白。
- 导航栏使用「图标 + ResumePilot 文字」组合；浅色主题用白色/透明底。

## 4. 字体

```css
font-family: Inter, "PingFang SC", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif;
```

| 类型 | 字号 |
| --- | --- |
| 页面主标题 | 28–36px（`text-3xl` / `lg:text-4xl`，`font-bold`）|
| 页面副标题 | 20–24px（`text-2xl`，`font-bold`）|
| 卡片标题 | 16–20px（`text-base`，`font-semibold`）|
| 正文 | 14–16px（`text-sm`）|
| 辅助说明 | 12–13px（`text-xs` / `text-[11px]`）|
| 按钮 | 14–15px（`text-sm`）|

标题 600–700 字重，正文 400，辅助 400–500；不要过度使用粗体。

## 5. 布局与间距

现代 SaaS 工作台（对齐品牌设计稿）：外层为浅青绿渐变画布（`bg-gradient-shell`），内层是最大宽度 1520px 的圆角应用画框（桌面端 28px 圆角、轻阴影，高度撑满视口，内容在画框内滚动）；画框内左侧固定 216px 导航栏（`AppShell`），主面板使用 `bg-gradient-dashboard`，顶部 64px 工具栏承载全局搜索、通知面板与账号菜单，主内容区最大宽度 1360px（padding `px-4 py-4 md:px-6 md:py-5 lg:px-8 lg:pt-4 lg:pb-6`）。列表 / 卡片网格间距 `gap-4`（16px），区块间距 `space-y-4`。4px 基准。

| 元素 | 尺寸 |
| --- | --- |
| 应用画框 | 最大宽度 1520px，圆角 28px |
| Sidebar | 216px（`lg` 以下改为左侧抽屉，抽屉内含搜索、账号与退出）|
| Topbar | 64px（`h-16`）|
| 卡片圆角 | Dashboard 卡片 `rounded-[20px]`，其他页面 `rounded-2xl`（16px）|
| 按钮 / 输入框圆角 | `rounded-[10px]`（shadcn 组件已统一；Dashboard 主 CTA 用全圆角）|
| 卡片内边距 | `p-4 xl:p-5` / `p-5` / `p-6` |

顶栏交互：搜索框提交后跳转 `/internships?q=` 并按关键词过滤；通知面板根据真实简历完成度、AI 配置与热招岗位生成可点击提醒；头像菜单提供「个人中心」与「退出登录」。

编辑器页（`/resumes/:id/edit`）是例外：全屏三栏（顶部 64px 工具栏 + 左 460px 面板 + 右侧纸面预览），不套
`AppShell`。

## 6. 组件规则

- 通用组件在 `src/components/ui/*`（shadcn/ui，基于 `radix-ui` + `cn` 包）。不要引入 clsx / tailwind-merge。
- **Button**：Primary `bg-primary` hover `bg-brand-hover`；Secondary/Outline 白底浅灰边框，hover 浅青绿底
  （`--accent`）；Ghost hover 浅青绿；Destructive 浅红底。点击有 `scale-[0.98]` 反馈，Focus 用 `ring-ring/50`。
- **Card**：白底、`rounded-2xl`、边框 `--border`、极轻阴影；带交互的卡片用 `.card-hover`（hover 上浮 2px +
  淡紫阴影）。不要让所有卡片都有明显阴影。
- **Input / Textarea**：白底、边框 `--input`、Focus 品牌紫边框 + `ring-ring/50`、placeholder `#8FA3A1`。
- **Navigation**：默认中性色；当前项 `bg-accent` + `text-primary` + 图标主色。
- **Dialog**：白底、`rounded-2xl`、柔和阴影；标题 / 描述 / 操作区清晰。
- 过渡期封装 `components/ui-legacy.tsx`（`SectionCard` / `TextField` / `TextAreaField` / `Spinner` / `EmptyState`）
  只给 `ResumeForm` 用，新代码直接用 `@/components/ui/*`。

## 7. 图标

统一 `lucide-react`，线性、细笔画（`strokeWidth={1.8}` 左右），导航图标 `size-5`，功能图标 `size-4`/`size-[18px]`。
不要混用其他图标库，不用 Emoji 代替功能图标。

## 8. 动效

- Hover / 状态：150–200ms（按钮、导航用 `transition-colors` / `transition-all`）。
- 卡片 Hover：上浮 2px（`.card-hover`）。
- 按钮点击：轻微缩放 `scale-[0.98]`。
- Loading：`Skeleton` 骨架屏或 `Loader2` 旋转图标；AI 分析中用 `AnalysisSkeleton`。
- 全局支持 `prefers-reduced-motion`（见 `index.css`）。避免弹跳、闪烁、粒子动画和影响效率的长动画。

## 9. 页面规范

- **Dashboard（`/`）**：按品牌设计稿实现。Hero 为「你好，开启职业新旅程」+ 副标题 + 主 CTA「开始制作简历」+ 右侧三色丝带主视觉；三张快捷卡片（简历管理完成度环 / AI 优化建议 / 实习准备）；下方三栏为「职业成长」（近 7 天完成度快照，按真实数据记录在本地，无历史时如实显示起步状态）、「热门机会」（腾讯 / 字节跳动 / 阿里巴巴，点击打开岗位详情并引导去 AI 优化）、品牌海报（`public/dashboard/slogan-poster.png`，由品牌海报设计稿裁切）。
- **简历管理（`/resumes`）**：信息结构清晰、版本管理、模板徽章；偏专业，少装饰。
- **编辑器（`/resumes/:id/edit`）**：写简历 / 设计 / 检查 / 分享 四标签页；设计页用模板画廊卡片。
- **AI 优化（`/resumes/:id/ai`）**：浅青绿作为 AI 识别色；不是聊天机器人界面，而是「匹配度评分 + 关键词 +
  原文/改写对比 + 逐条应用」的分析工作台。
- **实习机会（`/internships`）**：公司头像色块、城市/学历/薪资标签、收藏与投递入口、简洁分类筛选。
- **职业规划（`/career`）**：成长路径、指标卡、技能画像，青绿色 / 薄荷绿 / 天蓝适度区分。
- **登录与注册（`/login`、`/register`）**：按参考图实现双模式认证页。浅青绿渐变画布叠加柔光波浪与左下角城市天际线（`components/auth/AuthBackdrop.tsx`）；左侧为三色丝带 + 环绕轨道 + 「Make Your Next Move Matter. / 去更大的世界发光吧。」主视觉（`components/auth/AuthHeroVisual.tsx`），右侧为半透明圆角卡片（`.auth-card`）。顶部为「登录 / 注册」系统切换（支持左右方向键与 Home / End），切换时同步路由并保留 `from` 回跳地址；输入框使用 `AuthField`（常驻标签 + 图标 + 失焦校验 + 错误提示）。登录模式包含「记住登录状态」（勾选写入 `localStorage`，取消写入 `sessionStorage`）、密码显示切换与「忘记密码？」说明弹窗；注册模式包含昵称、确认密码、密码强度条、用户协议 / 隐私政策弹窗与必选勾选；第三方登录按钮以弹窗说明暂未接入 OAuth。提交时校验全部字段，多字段错误显示顶部摘要并可点击定位，服务端错误在表单顶部提示。

## 10. 响应式与无障碍

- 桌面完整侧边栏；`lg` 以下侧边栏改为抽屉（`AppShell` 已实现）；卡片单列/两列自适应。
- 触控目标不小于 36px；图标按钮必须有 `aria-label`。
- 正文与背景对比度足够；状态不能只靠颜色（配图标/文字）。
- 所有交互元素有清晰 Focus 状态；表单错误提示明确。

## 11. 严格执行规则

1. 优先复用已有组件和设计 Token。
2. 不随意创造新的品牌颜色，不在组件里写死十六进制色值（模板纸面内部除外）。
3. 不随意改变 Logo。
4. 不使用传统企业管理后台风格（大面积深色侧栏/高密度表格）。
5. 不使用过度装饰的渐变。
6. 不使用大面积深色背景作为默认主题。
7. 不让所有卡片都拥有明显阴影。
8. 不滥用 Emoji。
9. 不随意改变全站圆角规范。
10. 保持全站一致的字体、间距、颜色和交互规则。
11. 新增页面必须遵循本 Design System。
12. 优先保证用户体验和信息可读性，而不是单纯追求视觉效果。

视觉关键词：**Fresh / Friendly / Creative / Elegant / Professional / Youthful**
