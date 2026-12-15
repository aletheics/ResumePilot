# 本地开发与排障

## 启动

```sh
pnpm install
pnpm dev                       # 同时起前端 5173 和后端 4000
# 或者分开：
pnpm dev:web                   # http://localhost:5173
pnpm dev:server                # http://localhost:4000
```

后端是 `tsx watch`，改 `apps/server/src` 自动重启。前端 Vite HMR。

健康检查：`curl http://localhost:4000/api/health` 应返回 `{"ok":true,...}`。

## 环境变量

- 后端：`apps/server/.env.example`（`PORT=4000`、`CORS_ORIGIN=http://localhost:5173`、`JWT_SECRET`）。
  默认值在 `apps/server/src/config.ts`，本地不建 `.env` 也能跑。
- 前端：默认走 Vite 代理 `/api → http://localhost:4000`，无需配置；部署时设 `VITE_API_BASE_URL`。
- 数据文件默认 `apps/server/data/db.json`，已 gitignore。测试时可临时指定：`DB_FILE=/tmp/x.json PORT=4011 node dist/index.js`。

## 常见问题

### `Port 5173 is already in use`

Vite 配置了 `strictPort: true`，不会换端口。找出占用进程并结束：

```powershell
netstat -ano | findstr :5173
powershell -NoProfile -Command "Stop-Process -Id <PID> -Force"
```

（Git Bash 下同样可用 `netstat -ano | grep 5173`。）

### 「不允许的来源：http://localhost:5174」

说明前端被跑到了 5174。现在只允许 5173：结束多余的 Vite 实例，从 `apps/web` 重新 `pnpm run dev`。

### 注册 / 请求失败但后端正常

确认请求来源是 `http://localhost:5173`；如果配置了 `CORS_ORIGIN` 环境变量，确认里面包含这个地址。

### 打印 / 导出 PDF 不对

打印样式在 `apps/web/src/index.css` 的 `@media print`，只显示 `#resume-paper`。确认模板渲染在 `ResumePreview` 的
`#resume-paper` 内，且没有其他元素使用同一 id。

### 旧简历缺少新字段

`apps/server/src/lib/resume.ts` 的 `normalizeResumeData` 会给缺失字段补默认值；如果前端直接读到 `undefined`，
先检查是不是绕过了它，或类型里字段是可选的。

## 提交前

```sh
pnpm typecheck
pnpm build
```

接口改动可以用 curl 对临时 DB 冒烟测试，测完结束进程并删除临时文件。
