import { Router } from 'express';
import { requireAuth } from '../lib/auth.js';
import { readDb } from '../lib/db.js';
import { analyzeWithAiProvider, buildMockAnalysis } from '../lib/ai.js';
import { normalizeResumeData } from '../lib/resume.js';
import type { AnalyzeResult } from '../types.js';

const router = Router();

router.use(requireAuth);

router.post('/analyze', async (req, res, next) => {
  try {
    const jd = String(req.body?.jd ?? '').trim();
    if (jd.length < 30) {
      return res.status(400).json({ error: 'JD 内容太短，请粘贴完整的岗位描述' });
    }

    const data = normalizeResumeData(req.body?.resume);
    const db = await readDb();
    const settings = db.aiSettings.find((item) => item.userId === req.userId);

    if (settings?.apiKey) {
      try {
        const analysis = await analyzeWithAiProvider(settings, data, jd);
        const result: AnalyzeResult = { analysis, provider: 'openai' };
        return res.json(result);
      } catch (error) {
        const result: AnalyzeResult = {
          analysis: buildMockAnalysis(data, jd),
          provider: 'mock',
          notice: `AI 接口调用失败，已使用本地规则分析：${(error as Error).message}`,
        };
        return res.json(result);
      }
    }

    const result: AnalyzeResult = {
      analysis: buildMockAnalysis(data, jd),
      provider: 'mock',
      notice: '尚未配置 AI API Key，当前为本地规则分析结果（到「AI 设置」里填 Key 即可启用大模型）',
    };
    return res.json(result);
  } catch (error) {
    return next(error);
  }
});

export default router;
