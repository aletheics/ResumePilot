# 简历主题色可自定义（多种配色预设）

Status: accepted (2026-12-15)

全站主配色切换为青绿 + 珊瑚橙后，简历模板里所有强调元素固定使用青绿色，无法按用户喜好调整。

## 决定

- 简历模型增加 `accent: string`（#RRGGBB），服务端 `normalizeAccent` 校验，非法值回落 `#0E9F8E`；
  旧数据在读取 / 复制 / 恢复时自动补默认值；`ResumeSummary` 也带 accent 字段。
- 编辑器「设计」标签页新增「简历主题色」选择器：8 个预设（青绿 `#0E9F8E`、海蓝 `#2F6BFF`、
  天青 `#0F8FA8`、珊瑚 `#FF8E72`、玫瑰 `#D2557A`、琥珀 `#C98A2B`、森绿 `#2E7D5B`、墨黑 `#1D2E2C`）
  + 原生取色器自定义任意颜色；点击后防抖/即时 PUT 保存并 toast 提示。
- 模板通过 `ResumeAccentContext`（`components/templates/shared.tsx` 的 `useResumeAccent` / `withAlpha`）读取主题色：
  求职意向文字、栏目标题、分隔线、要点圆点、侧栏底色等强调元素统一跟随 accent；无彩色模板（学术 / 黑白公文）也使用 accent 绘制标题下划线与小方块。
- `ResumePreview` 接收 `accent` 并注入 context，编辑器预览与打印克隆都会带上当前主题色。

## 后果

- 简历里的颜色不再固定为青绿色，用户可逐份简历选择不同强调色。
- 新增模板应使用 `useResumeAccent()` 而不是硬编码 hex，确保跟随用户设置。
- 打印 / 导出 PDF 会保留所选主题色（print-color-adjust: exact）。
