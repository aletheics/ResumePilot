import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { isAllowedOrigin, PORT } from './config.js';
import { DB_FILE } from './config.js';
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
  res.json({ ok: true, service: 'resumepilot-server', dataFile: DB_FILE });
});

app.use('/api/auth', authRouter);
app.use('/api/resumes', resumesRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/ai', aiRouter);
app.use('/api/applications', applicationsRouter);
app.use('/api/letters', lettersRouter);
app.use('/api/opportunities', opportunitiesRouter);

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
