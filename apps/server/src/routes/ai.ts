import { Router } from 'express';
import { requireAuth } from '../lib/auth.js';
import { readDb } from '../lib/db.js';
import {
  analyzeWithAiProvider,
  buildMockAnalysis,
  buildMockCoverLetter,
  buildMockRewrite,
  draftCoverLetterWithAiProvider,
  rewriteWithAiProvider,
} from '../lib/ai.js';
import { normalizeResumeData } from '../lib/resume.js';
import { consumeSharedQuota, resolveAi, type ResolvedAi } from '../lib/shared-ai.js';
import { parseTemplateFile, TemplateParseError } from '../lib/template-file.js';
import type { AnalyzeResult, AssistantResult, CoverLetterDraftResult } from '../types.js';

const router = Router();

router.use(requireAuth);

const QUOTA_EXHAUSTED_NOTICE = '今日平台免费 AI 额度已用完，明天会自动恢复；也可以到「个人中心 → AI 接口配置」填自己的 API Key 继续使用。';

/**
 * 决定这一次能不能调大模型：
 * - source 为 none：没有共享模型也没填 Key，直接回落本地规则；
 * - source 为 shared：调用前扣一次额度，用完就回落。
 * 返回值里 settings 非空才表示可以真正调用。
 */
function takeShared(
  resolved: ResolvedAi,
  userId: string,
): { ok: true } | { ok: false; notice: string } {
  if (resolved.source !== 'shared') return { ok: true };
  if (!consumeSharedQuota(userId)) return { ok: false, notice: QUOTA_EXHAUSTED_NOTICE };
  return { ok: true };
}

router.post('/analyze', async (req, res, next) => {
  try {
    const jd = String(req.body?.jd ?? '').trim();
    if (jd.length < 30) {
      return res.status(400).json({ error: 'JD 内容太短，请粘贴完整的岗位描述' });
    }

    const data = normalizeResumeData(req.body?.resume);
    const db = await readDb();
    const userId = req.userId as string;
    const settings = db.aiSettings.find((item) => item.userId === req.userId);
    const resolved = resolveAi(userId, settings);

    if (resolved.settings) {
      const gate = takeShared(resolved, userId);
      if (!gate.ok) {
        const result: AnalyzeResult = {
          analysis: buildMockAnalysis(data, jd),
          provider: 'mock',
          notice: gate.notice,
        };
        return res.json(result);
      }
      try {
        const analysis = await analyzeWithAiProvider(resolved.settings, data, jd);
        const result: AnalyzeResult = {
          analysis,
          provider: 'openai',
          model: resolved.settings.model,
          aiSource: resolved.source === 'shared' ? 'shared' : 'user',
          notice:
            resolved.source === 'shared'
              ? '本次使用平台共享模型，无需自己的 API Key；额度按天计算。'
              : undefined,
        };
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

router.post('/assistant', async (req, res, next) => {
  try {
    const instruction = String(req.body?.instruction ?? '').trim();
    if (instruction.length < 2) {
      return res.status(400).json({ error: '请告诉 AI 你想怎么改简历，例如「把实习经历写得更量化」' });
    }
    const targetJob = String(req.body?.targetJob ?? '').trim();
    const modeRaw = String(req.body?.mode ?? 'suggest');
    const mode = modeRaw === 'auto' || modeRaw === 'ask' ? modeRaw : 'suggest';
    const templateText = String(req.body?.templateText ?? '').trim().slice(0, 6000);
    const templateImageRaw = String(req.body?.templateImage ?? '').trim();
    const templateImage = templateImageRaw.startsWith('data:image/')
      ? templateImageRaw.slice(0, 12 * 1024 * 1024)
      : '';
    const answers = String(req.body?.answers ?? '').trim().slice(0, 2000);
    const askQuestions = mode === 'ask' && !answers;
    const data = normalizeResumeData(req.body?.resume);
    const db = await readDb();
    const userId = req.userId as string;
    const settings = db.aiSettings.find((item) => item.userId === req.userId);
    const resolved = resolveAi(userId, settings);
    const options = { askQuestions, templateText, templateImage, answers };

    if (resolved.settings) {
      const gate = takeShared(resolved, userId);
      if (!gate.ok) {
        const result: AssistantResult = {
          ...buildMockRewrite(data, instruction, targetJob, options),
          aiSource: 'shared',
          notice: gate.notice,
        };
        return res.json(result);
      }
      try {
        // 配置了大模型时完全交给 AI 理解意图并决定如何修改，服务端不做关键词干预
        const result = await rewriteWithAiProvider(
          resolved.settings,
          data,
          instruction,
          targetJob,
          options,
        );
        return res.json({
          ...result,
          aiSource: resolved.source === 'shared' ? 'shared' : 'user',
        });
      } catch (error) {
        const result: AssistantResult = {
          ...buildMockRewrite(data, instruction, targetJob, options),
          notice: `AI 接口调用失败，已使用本地规则改写：${(error as Error).message}`,
        };
        return res.json(result);
      }
    }

    const result: AssistantResult = buildMockRewrite(data, instruction, targetJob, options);
    return res.json(result);
  } catch (error) {
    return next(error);
  }
});

router.post('/cover-letter', async (req, res, next) => {
  try {
    const data = normalizeResumeData(req.body?.resume);
    const input = {
      company: String(req.body?.company ?? '').trim(),
      role: String(req.body?.role ?? '').trim(),
      jd: String(req.body?.jd ?? '').trim(),
    };
    const db = await readDb();
    const userId = req.userId as string;
    const settings = db.aiSettings.find((item) => item.userId === req.userId);
    const resolved = resolveAi(userId, settings);

    if (resolved.settings) {
      const gate = takeShared(resolved, userId);
      if (!gate.ok) {
        const result: CoverLetterDraftResult = {
          ...buildMockCoverLetter(data, input),
          notice: gate.notice,
        };
        return res.json(result);
      }
      try {
        const result = await draftCoverLetterWithAiProvider(resolved.settings, data, input);
        return res.json({
          ...result,
          aiSource: resolved.source === 'shared' ? 'shared' : 'user',
        });
      } catch (error) {
        const result: CoverLetterDraftResult = {
          ...buildMockCoverLetter(data, input),
          notice: `AI 接口调用失败，已使用本地模板生成：${(error as Error).message}`,
        };
        return res.json(result);
      }
    }
    return res.json(buildMockCoverLetter(data, input));
  } catch (error) {
    return next(error);
  }
});

router.post('/template-parse', async (req, res, next) => {
  try {
    const fileName = String(req.body?.fileName ?? '');
    const mimeType = String(req.body?.mimeType ?? '');
    const dataBase64 = String(req.body?.dataBase64 ?? '');
    if (!dataBase64) {
      return res.status(400).json({ error: '请选择要上传的模板文件' });
    }
    const parsed = await parseTemplateFile({ fileName, mimeType, dataBase64 });
    return res.json(parsed);
  } catch (error) {
    if (error instanceof TemplateParseError) {
      return res.status(400).json({ error: error.message });
    }
    return next(error);
  }
});

export default router;
