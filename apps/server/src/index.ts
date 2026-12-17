import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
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
import shareRouter, { sharePreviewMeta } from './routes/share.js';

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
app.use('/api/share', shareRouter);

// 生产部署：同源托管前端构建产物（apps/web/dist → web/），并让 SPA 路由回退到 index.html
if (existsSync(PUBLIC_DIR)) {
  const indexFile = path.join(PUBLIC_DIR, 'index.html');
  let indexHtmlCache: string | null = null;

  app.use(
    express.static(PUBLIC_DIR, {
      index: false,
      etag: true,
      setHeaders: (res, filePath) => {
        // Vite 产物带内容 hash，可以放心长缓存；index.html 和图标保持每次校验
        if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        } else {
          res.setHeader('Cache-Control', 'no-cache');
        }
      },
    }),
  );

  app.get('*', async (req, res, next) => {
    if (req.path === '/api' || req.path.startsWith('/api/')) {
      next();
      return;
    }

    const shareMatch = /^\/r\/([a-f0-9]{32})\/?$/.exec(req.path);
    if (!shareMatch) {
      res.sendFile(indexFile);
      return;
    }

    // 分享页把标题和描述写进 HTML，这样微信 / 社区里贴链接有正常的卡片预览
    try {
      if (indexHtmlCache === null) indexHtmlCache = await readFile(indexFile, 'utf8');
      const meta = await sharePreviewMeta(shareMatch[1]!);
      const title = meta?.title ?? 'ResumePilot 简历';
      const description = meta?.description ?? '用 ResumePilot 制作的简历';
      const escaped = (value: string) =>
        value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      const html = indexHtmlCache
        .replace(/<title>[\s\S]*?<\/title>/, `<title>${escaped(title)} · ResumePilot</title>`)
        .replace(
          '</head>',
          [
            `<meta property="og:title" content="${escaped(title)}" />`,
            `<meta property="og:description" content="${escaped(description)}" />`,
            '<meta property="og:type" content="profile" />',
            `<meta property="og:url" content="https://${req.get('host') ?? ''}${req.path}" />`,
            '<meta name="twitter:card" content="summary" />',
            '</head>',
          ].join('\n'),
        );
      res.type('html').setHeader('Cache-Control', 'no-cache').send(html);
    } catch {
      res.sendFile(indexFile);
    }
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
