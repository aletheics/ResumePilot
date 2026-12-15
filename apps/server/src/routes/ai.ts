import { Router } from 'express';
import { requireAuth } from '../lib/auth.js';
import { readDb } from '../lib/db.js';
import {
  analyzeWithAiProvider,
  buildMockAnalysis,
  buildMockCoverLetter,
  buildMockRewrite,
  detectStructuredChanges,
  draftCoverLetterWithAiProvider,
  rewriteWithAiProvider,
} from '../lib/ai.js';
import { normalizeResumeData } from '../lib/resume.js';
import { parseTemplateFile, TemplateParseError } from '../lib/template-file.js';
import type { AnalyzeResult, AssistantResult, CoverLetterDraftResult } from '../types.js';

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
        const result: AnalyzeResult = { analysis, provider: 'openai', model: settings.model };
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
    const settings = db.aiSettings.find((item) => item.userId === req.userId);
    const options = { askQuestions, templateText, templateImage, answers };
    const deterministic = askQuestions ? [] : detectStructuredChanges(data, instruction);

    if (settings?.apiKey) {
      try {
        const result = await rewriteWithAiProvider(settings, data, instruction, targetJob, options);
        if (deterministic.length > 0) {
          const touchedFields = new Set(deterministic.map((item) => item.field));
          const restSuggestions = result.suggestions.filter(
            (item) => !(item.section === 'basics' && touchedFields.has(item.field)),
          );
          const changedLabels = deterministic
            .map((item) => (item.field === 'summary' && !item.rewritten ? '清空自我评价' : item.rewritten))
            .join('、');
          return res.json({
            ...result,
            reply: `${result.reply}（已同步修改：${changedLabels}）`,
            suggestions: [...deterministic, ...restSuggestions],
          });
        }
        return res.json(result);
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
    const settings = db.aiSettings.find((item) => item.userId === req.userId);

    if (settings?.apiKey) {
      try {
        const result = await draftCoverLetterWithAiProvider(settings, data, input);
        return res.json(result);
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
