# UI 使用 shadcn/ui（radix-nova 风格）+ Tailwind CSS v4

Status: accepted (2026-12-11)

早期页面使用手写的 `components/ui.tsx`（174 行，只有 Button/TextField/SectionCard/Spinner/EmptyState），缺少
Dialog、Select、Tabs、Toast 等交互组件。手写这些组件耗时且无障碍支持差。

## 决定

- 使用 shadcn CLI 初始化 `apps/web`：`components.json`（style `radix-nova`，`baseColor: neutral`，base
  library 选 radix），组件生成到 `apps/web/src/components/ui/`，通过 `@/components/ui/*` 引用。
- 配置 `@` 别名：`tsconfig.json` 的 `paths` + `vite.config.ts` 的 `resolve.alias`。
- shadcn 新版使用 `cn` 包（`shadcn-ui/cn`，clsx + tailwind-merge 的替代），不再安装 clsx / tailwind-merge。
- 旧的 `ui.tsx` 改名为 `ui-legacy.tsx`，重写为对 shadcn 组件的薄封装，避免逐页大改；新代码不依赖它。
- 已安装组件：button、input、textarea、label、card、dialog、select、tabs、badge、progress、skeleton、separator、
  scroll-area、sonner。

## 后果

- 添加组件：`pnpm --filter @resumepilot/web exec shadcn add <name>` 或
  `cd apps/web && pnpm dlx shadcn@latest add <name>`。网络偶发超时时重试即可。
- 组件的圆角/颜色通过 CSS 变量控制（`index.css`），不要直接改 `ui/*` 里的颜色类。
- shadcn 组件属于项目源码，可以按设计规范调整（如把圆角改为 `rounded-[10px]`、`rounded-2xl`）。
- `resume` 表单中 `SectionCard` / `TextField` / `TextAreaField` 仍从 `ui-legacy.tsx` 引用，属于可接受的过渡状态。
