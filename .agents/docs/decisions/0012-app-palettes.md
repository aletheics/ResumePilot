# 8 套整体配色与配色切换

Status: accepted (2026-12-15)

`public/dashboard` 提供了 8 张不同颜色的「去更大的世界发光吧」主题海报（青绿 qinglv、海蓝 hailan、
天青 tianqing、珊瑚 shanhu、玫瑰 meigui、琥珀 hupo、森绿 senlv、墨黑 mohei），希望整体界面颜色与海报一致，
并允许用户切换。

## 决定

- `lib/app-palettes.ts` 定义 `APP_PALETTES`（id / 名称 / 主色 / 海报路径），并提供 `buildPaletteVars()`：
  根据主色自动派生浅色与深色两套完整 CSS 变量（primary、accent、背景、边框、阴影、全部渐变等）。
- 将 8 张原始海报裁出中间圆角卡片，生成 `public/dashboard/poster-<id>.webp`（透明圆角、860px 宽）；
  首页「去更大的世界发光吧」卡片根据当前配色显示 `palette.poster`。
- `lib/theme-context.tsx` 的 `ThemeProvider` 统一管理深浅模式 + 当前配色，持久化到 localStorage
  （`resumepilot.theme`、`resumepilot.palette`），并把变量以内联样式写到 `document.documentElement`，
  因此会覆盖 `:root` 与 `.dark` 的默认值。
- 账号菜单新增「主题配色」打开 `ThemePaletteDialog`：8 张海报缩略图 + 颜色圆点 + 名称，点击即时切换。
- `lib/theme.ts` / `lib/theme.tsx` 作为兼容转发入口，实际实现在 `theme-context.tsx`。
- 简历自身的主题色（`Resume.accent`）仍然独立保存在每份简历上，与整体配色互不影响。

## 后果

- 切换整体配色后，按钮、导航选中态、页面背景、点阵、登录页渐变、进度环、图表、海报等全部同步变化。
- 深色模式下会根据主色自动生成暗色变体与亮色主色，保持对比度。
- 新增配色只需在 `APP_PALETTES` 增加一项并提供对应海报即可。
