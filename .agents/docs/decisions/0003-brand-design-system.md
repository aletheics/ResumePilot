# 品牌设计系统：靛紫主色 + 浅色主题 + Calm 之后的换代

Status: accepted (2026-12-15)

项目最早使用中性黑白灰，随后引入 Reactive Resume 的 Calm 配色（暖纸底 + 苔绿 `#337344`）。确认品牌定位后，
改为 ResumePilot 自己的靛紫视觉体系：面向中国大学生的 AI 职业成长平台，「去更大的世界发光吧」。

## 决定

- 主色：Primary `#6254F5`（hover `#5144E5`）、Primary Light `#EEECFF`、Primary Soft `#F5F3FF`、Secondary
  `#9690FF`、Secondary Deep `#514DE8`。
- 强调色：Mint `#9ADFD1` / `#E8F8F3`、Peach `#FFB29C` / `#FFF0EA`、Sky `#A9C8FF`。
- 中性色：Background `#F7F7FD`、Card `#FFFFFF`、Secondary `#F2F2FA`、Border `#EAEAF2`、Text `#252640` /
  `#777991`，占位符 `#A3A5B8`。
- 品牌渐变与工具类定义在 `src/index.css`；圆角 `--radius: 0.75rem`，卡片 `rounded-2xl`，按钮/输入框
  `rounded-[10px]`。
- 字体：Inter / PingFang SC / Microsoft YaHei / Noto Sans SC，不再使用衬线标题。
- 品牌图标：`apps/web/public/icon.png`（三色交织丝带），`BrandLogo` 组件统一引用。
- 完整规则见 `apps/web/DESIGN.md`。

## 后果

- 任何绿色（`#337344`、`#6FC082` 等）与 Calm 配色都不得再出现。
- 模板纸面内部保留黑白灰文字，强调元素统一用 `RESUME_ACCENT = '#6254F5'`。
- 新增页面不能自创品牌色、渐变用法或圆角；需要扩展时先改 `DESIGN.md` 并记录新的决策。
