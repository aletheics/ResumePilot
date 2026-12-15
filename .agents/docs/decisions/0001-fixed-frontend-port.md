# 前端固定使用 5173，后端 CORS 只认这一个来源

Status: accepted (2026-12-15)

开发时 Vite 发现 5173 被占用会自动顺延到 5174，但后端 CORS 白名单是显式列表，于是从 5174 发出的注册请求
报「不允许的来源：http://localhost:5174」。同时存在两个 Vite 实例时也会让人分不清访问的是哪一个。

## 决定

- `apps/web/vite.config.ts`：`server.port: 5173`、`strictPort: true`。端口被占直接报错退出，不再悄悄换端口。
- `apps/server/src/config.ts`：`FRONTEND_PORT = 5173`，`CORS_ORIGIN` 默认只允许 `http://localhost:5173`；
  `isAllowedOrigin` 只做白名单匹配，不再在开发环境放行任意 localhost 端口。
- `apps/server/.env.example` 同步为单个地址。

## 后果

- 启动前如果 5173 被占，需要先结束旧的 Vite 进程（见 `runbooks/local-development.md`）。
- 部署到公网时通过环境变量 `CORS_ORIGIN` 显式配置真实域名，多个来源仍可用英文逗号分隔。
- 如果以后确实需要多端口，先改本决策，再同时改 `FRONTEND_PORT` 和 `.env.example`。
