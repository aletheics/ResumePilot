import { Router } from 'express';
import { requireAuth } from '../lib/auth.js';
import { mutateDb, readDb } from '../lib/db.js';
import { sharedAiStatus, sharedQuota } from '../lib/shared-ai.js';
import type { AiSettingsRecord } from '../types.js';

const router = Router();

router.use(requireAuth);

const DEFAULT_BASE_URL = 'https://api.openai.com/v1';
const DEFAULT_MODEL = '';

function maskKey(apiKey: string): string {
  if (!apiKey) return '';
  if (apiKey.length <= 8) return '****';
  return `${apiKey.slice(0, 4)}****${apiKey.slice(-4)}`;
}

/** 前端要展示的共享模型信息：只给模型名和剩余次数，永远不含 Key */
function sharedView(userId: string) {
  const status = sharedAiStatus();
  if (!status.enabled) return { enabled: false as const };
  const quota = sharedQuota(userId);
  return {
    enabled: true as const,
    model: status.model,
    remaining: quota.remaining,
    limit: quota.limit,
  };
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
        shared: sharedView(req.userId as string),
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
    if (!model) {
      return res.status(400).json({ error: '请选择或填写模型名称' });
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
        shared: sharedView(req.userId as string),
      },
    });
  } catch (error) {
    return next(error);
  }
});

function chatEndpoint(baseUrl: string): string {
  const base = baseUrl.trim().replace(/\/+$/, '');
  return base.endsWith('/chat/completions') ? base : `${base}/chat/completions`;
}

function modelsEndpoint(baseUrl: string): string {
  const base = baseUrl.trim().replace(/\/+$/, '').replace(/\/chat\/completions$/, '');
  return `${base}/models`;
}

/** 按用户填写的配置或已保存的配置，拉取 OpenAI 兼容接口的模型列表 */
router.post('/ai/models', async (req, res, next) => {
  try {
    const db = await readDb();
    const saved = db.aiSettings.find((item) => item.userId === req.userId);
    const baseUrl = String(req.body?.baseUrl ?? '').trim() || saved?.baseUrl || DEFAULT_BASE_URL;
    // 获取模型列表必须使用用户本次填写的 API Key，不再自动回退到已保存的 Key
    const apiKey = String(req.body?.apiKey ?? '').trim();

    if (!/^https?:\/\//.test(baseUrl)) {
      return res.status(400).json({ error: 'Base URL 需要以 http:// 或 https:// 开头' });
    }
    if (!apiKey) {
      return res.status(400).json({ error: '请先填写 API Key，再获取模型列表' });
    }

    const headers: Record<string, string> = { Authorization: `Bearer ${apiKey}` };

    let response: Response;
    try {
      response = await fetch(modelsEndpoint(baseUrl), {
        headers,
        signal: AbortSignal.timeout(20_000),
      });
    } catch {
      return res.status(502).json({ error: '无法连接到该接口，请检查 Base URL 或网络' });
    }

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      if (response.status === 401 || response.status === 403) {
        return res.status(400).json({
          error: `API Key 鉴权失败（HTTP ${response.status}），请检查 Key 是否正确、是否开通了该厂商的模型权限`,
        });
      }
      return res.status(502).json({
        error: `获取模型列表失败（HTTP ${response.status}）${detail ? `：${detail.slice(0, 160)}` : ''}`,
      });
    }

    const payload = (await response.json().catch(() => null)) as
      | { data?: Array<{ id?: unknown }>; models?: Array<{ id?: unknown; name?: unknown }> }
      | unknown[]
      | null;
    const list: string[] = [];
    const pushId = (value: unknown) => {
      if (typeof value === 'string' && value.trim() && !list.includes(value.trim())) {
        list.push(value.trim());
      }
    };
    if (Array.isArray(payload)) {
      for (const item of payload) {
        if (item && typeof item === 'object') {
          const row = item as { id?: unknown; name?: unknown };
          pushId(row.id ?? row.name);
        } else {
          pushId(item);
        }
      }
    } else if (payload && typeof payload === 'object') {
      const data = (payload as { data?: Array<{ id?: unknown }> }).data;
      const models = (payload as { models?: Array<{ id?: unknown; name?: unknown }> }).models;
      if (Array.isArray(data)) for (const item of data) pushId(item?.id);
      if (Array.isArray(models)) for (const item of models) pushId(item?.id ?? item?.name);
    }

    list.sort((a, b) => a.localeCompare(b));
    return res.json({ models: list });
  } catch (error) {
    return next(error);
  }
});

/** 测试当前配置的模型是否可用：发送一条极短的对话请求 */
router.post('/ai/test', async (req, res, next) => {
  try {
    const db = await readDb();
    const saved = db.aiSettings.find((item) => item.userId === req.userId);
    const baseUrl = String(req.body?.baseUrl ?? '').trim() || saved?.baseUrl || '';
    const model = String(req.body?.model ?? '').trim() || saved?.model || '';
    const apiKey = String(req.body?.apiKey ?? '').trim() || saved?.apiKey || '';

    if (!/^https?:\/\//.test(baseUrl)) {
      return res.status(400).json({ error: 'Base URL 需要以 http:// 或 https:// 开头' });
    }
    if (!model) return res.status(400).json({ error: '请先填写或选择模型名称' });
    if (!apiKey) return res.status(400).json({ error: '请先填写 API Key' });

    let response: Response;
    try {
      response = await fetch(chatEndpoint(baseUrl), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0,
          max_tokens: 16,
          messages: [{ role: 'user', content: '请只回复两个字：可用' }],
        }),
        signal: AbortSignal.timeout(25_000),
      });
    } catch {
      return res.status(502).json({ error: '连接失败：无法访问该接口，请检查 Base URL 或网络' });
    }

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      return res.status(502).json({
        error: `测试失败（HTTP ${response.status}）${detail ? `：${detail.slice(0, 160)}` : ''}`,
      });
    }

    const payload = (await response.json().catch(() => null)) as {
      choices?: Array<{ message?: { content?: string } }>;
    } | null;
    const reply = payload?.choices?.[0]?.message?.content?.trim() ?? '';
    if (!reply) {
      return res.status(502).json({ error: '接口返回了响应，但内容为空，请检查模型名是否正确' });
    }
    return res.json({ ok: true, reply: reply.slice(0, 40) });
  } catch (error) {
    return next(error);
  }
});

export default router;

