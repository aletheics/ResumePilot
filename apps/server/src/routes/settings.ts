import { Router } from 'express';
import { requireAuth } from '../lib/auth.js';
import { mutateDb, readDb } from '../lib/db.js';
import type { AiSettingsRecord } from '../types.js';

const router = Router();

router.use(requireAuth);

const DEFAULT_BASE_URL = 'https://api.openai.com/v1';
const DEFAULT_MODEL = 'gpt-4o-mini';

function maskKey(apiKey: string): string {
  if (!apiKey) return '';
  if (apiKey.length <= 8) return '****';
  return `${apiKey.slice(0, 4)}****${apiKey.slice(-4)}`;
}

router.get('/ai', async (req, res, next) => {
  try {
    const db = await readDb();
    const settings = db.aiSettings.find((item) => item.userId === req.userId);
    return res.json({
      settings: {
        baseUrl: settings?.baseUrl ?? DEFAULT_BASE_URL,
        model: settings?.model ?? DEFAULT_MODEL,
        hasApiKey: Boolean(settings?.apiKey),
        apiKeyPreview: maskKey(settings?.apiKey ?? ''),
      },
    });
  } catch (error) {
    return next(error);
  }
});

router.put('/ai', async (req, res, next) => {
  try {
    const baseUrl = String(req.body?.baseUrl ?? '').trim() || DEFAULT_BASE_URL;
    const model = String(req.body?.model ?? '').trim() || DEFAULT_MODEL;
    const apiKey = String(req.body?.apiKey ?? '').trim();

    if (!/^https?:\/\//.test(baseUrl)) {
      return res.status(400).json({ error: 'Base URL 需要以 http:// 或 https:// 开头' });
    }

    const saved = await mutateDb((db) => {
      const existing = db.aiSettings.find((item) => item.userId === req.userId);
      if (existing) {
        existing.baseUrl = baseUrl;
        existing.model = model;
        if (apiKey) existing.apiKey = apiKey;
        existing.updatedAt = new Date().toISOString();
        return existing;
      }
      const created: AiSettingsRecord = {
        userId: req.userId as string,
        baseUrl,
        model,
        apiKey,
        updatedAt: new Date().toISOString(),
      };
      db.aiSettings.push(created);
      return created;
    });

    return res.json({
      settings: {
        baseUrl: saved.baseUrl,
        model: saved.model,
        hasApiKey: Boolean(saved.apiKey),
        apiKeyPreview: maskKey(saved.apiKey),
      },
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
