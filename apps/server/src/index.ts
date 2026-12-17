import { existsSync } from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { isAllowedOrigin, PORT, PUBLIC_DIR } from './config.js';
import { DB_FILE } from './config.js';
import { sharedAiStatus } from './lib/shared-ai.js';
import aiRouter from './routes/ai.js';
import applicationsRouter from './routes/applications.js';
import lettersRouter from './routes/letters.js';
import opportunitiesRouter from './routes/opportunities.js';
import authRouter from './routes/auth.js';
import resumesRouter from './routes/resumes.js';
import settingsRouter from './routes/settings.js';

const app = express();

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || isAllowedOrigin(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error(`不允许的来源：${origin}`));
    },
  }),
);
app.use(express.json({ limit: '15mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'resumepilot-server',
    dataFile: DB_FILE,
    // 部署后用来确认平台共享模型是否生效，只暴露开关和模型名，不含 Key
    sharedAi: sharedAiStatus(),
  });
});

app.use('/api/auth', authRouter);
app.use('/api/resumes', resumesRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/ai', aiRouter);
app.use('/api/applications', applicationsRouter);
app.use('/api/letters', lettersRouter);
app.use('/api/opportunities', opportunitiesRouter);

// 生产部署：同源托管前端构建产物（apps/web/dist → web/），并让 SPA 路由回退到 index.html
if (existsSync(PUBLIC_DIR)) {
  const indexFile = path.join(PUBLIC_DIR, 'index.html');
  app.use(express.static(PUBLIC_DIR, { index: false }));
  app.get('*', (req, res, next) => {
    if (req.path === '/api' || req.path.startsWith('/api/')) {
      next();
      return;
    }
    res.sendFile(indexFile);
  });
}

app.use((_req, res) => {
  res.status(404).json({ error: '接口不存在' });
});

app.use((error: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[server]', error);
  if (res.headersSent) return;
  res.status(500).json({ error: error.message || '服务器内部错误' });
});

app.listen(PORT, () => {
  console.log(`ResumePilot API 已启动: http://localhost:${PORT}`);
  console.log(`数据文件: ${DB_FILE}`);
});

export default app;
