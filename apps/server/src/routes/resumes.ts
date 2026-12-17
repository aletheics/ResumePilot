import { Router } from 'express';
import { requireAuth } from '../lib/auth.js';
import { mutateDb, readDb } from '../lib/db.js';
import {
  createDefaultResumeData,
  createId,
  normalizeAccent,
  normalizeResumeData,
  normalizeTemplate,
} from '../lib/resume.js';
import { createShareToken } from './share.js';
import type { Resume, ResumeSummary } from '../types.js';

const router = Router();

router.use(requireAuth);

function toSummary(resume: Resume): ResumeSummary {
  return {
    id: resume.id,
    title: resume.title,
    targetJob: resume.targetJob,
    template: normalizeTemplate(resume.template),
    accent: normalizeAccent(resume.accent),
    createdAt: resume.createdAt,
    updatedAt: resume.updatedAt,
    deletedAt: resume.deletedAt ?? null,
  };
}

router.get('/', async (req, res, next) => {
  try {
    const db = await readDb();
    const items = db.resumes
      .filter((resume) => resume.userId === req.userId && !resume.deletedAt)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map(toSummary);
    return res.json({ items });
  } catch (error) {
    return next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const title = String(req.body?.title ?? '').trim();
    const targetJob = String(req.body?.targetJob ?? '').trim();
    const now = new Date().toISOString();

    const resume = await mutateDb((db) => {
      const created: Resume = {
        id: createId('res'),
        userId: req.userId as string,
        title: title || '未命名简历',
        targetJob,
        template: normalizeTemplate(req.body?.template),
        accent: normalizeAccent(req.body?.accent),
        data: req.body?.data ? normalizeResumeData(req.body.data) : createDefaultResumeData(),
        createdAt: now,
        updatedAt: now,
      };
      db.resumes.push(created);
      return created;
    });

    return res.status(201).json({ resume });
  } catch (error) {
    return next(error);
  }
});

router.get('/trash', async (req, res, next) => {
  try {
    const db = await readDb();
    const items = db.resumes
      .filter((resume) => resume.userId === req.userId && resume.deletedAt)
      .sort((a, b) => (b.deletedAt ?? '').localeCompare(a.deletedAt ?? ''))
      .map(toSummary);
    return res.json({ items });
  } catch (error) {
    return next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const db = await readDb();
    const resume = db.resumes.find(
      (item) => item.id === req.params.id && item.userId === req.userId && !item.deletedAt,
    );
    if (!resume) return res.status(404).json({ error: '简历不存在或无权访问' });
    // 旧数据可能缺少后来新增的字段，读取时也走一遍 normalize，保证前端拿到的结构完整
    return res.json({
      resume: {
        ...resume,
        template: normalizeTemplate(resume.template),
        accent: normalizeAccent(resume.accent),
        data: normalizeResumeData(resume.data),
        shareToken: resume.shareToken ?? null,
      },
    });
  } catch (error) {
    return next(error);
  }
});

/** 开启公开分享：首次生成随机 token，重复调用返回同一个链接 */
router.post('/:id/share', async (req, res, next) => {
  try {
    const token = await mutateDb((db) => {
      const resume = db.resumes.find(
        (item) => item.id === req.params.id && item.userId === req.userId && !item.deletedAt,
      );
      if (!resume) return null;
      resume.shareToken ??= createShareToken();
      return resume.shareToken;
    });
    if (!token) return res.status(404).json({ error: '简历不存在或无权访问' });
    return res.json({ shareToken: token });
  } catch (error) {
    return next(error);
  }
});

/** 关闭公开分享：清空 token，之前发出的链接立即失效 */
router.delete('/:id/share', async (req, res, next) => {
  try {
    const removed = await mutateDb((db) => {
      const resume = db.resumes.find(
        (item) => item.id === req.params.id && item.userId === req.userId && !item.deletedAt,
      );
      if (!resume) return false;
      resume.shareToken = null;
      return true;
    });
    if (!removed) return res.status(404).json({ error: '简历不存在或无权访问' });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const updated = await mutateDb((db) => {
      const resume = db.resumes.find(
        (item) => item.id === req.params.id && item.userId === req.userId && !item.deletedAt,
      );
      if (!resume) return null;

      if (typeof req.body?.title === 'string' && req.body.title.trim()) {
        resume.title = req.body.title.trim();
      }
      if (typeof req.body?.targetJob === 'string') {
        resume.targetJob = req.body.targetJob.trim();
      }
      if (typeof req.body?.template === 'string') {
        resume.template = normalizeTemplate(req.body.template);
      }
      if (typeof req.body?.accent === 'string') {
        resume.accent = normalizeAccent(req.body.accent);
      }
      if (req.body?.data) {
        resume.data = normalizeResumeData(req.body.data);
      }
      resume.updatedAt = new Date().toISOString();
      return resume;
    });

    if (!updated) return res.status(404).json({ error: '简历不存在或无权访问' });
    return res.json({ resume: updated });
  } catch (error) {
    return next(error);
  }
});

router.post('/:id/duplicate', async (req, res, next) => {
  try {
    const copy = await mutateDb((db) => {
      const source = db.resumes.find(
        (item) => item.id === req.params.id && item.userId === req.userId && !item.deletedAt,
      );
      if (!source) return null;

      const now = new Date().toISOString();
      const duplicated: Resume = {
        ...source,
        id: createId('res'),
        title: `${source.title}（副本）`,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        template: normalizeTemplate(source.template),
        accent: normalizeAccent(source.accent),
        data: normalizeResumeData(source.data),
      };
      db.resumes.push(duplicated);
      return duplicated;
    });

    if (!copy) return res.status(404).json({ error: '简历不存在或无权访问' });
    return res.status(201).json({ resume: copy });
  } catch (error) {
    return next(error);
  }
});

/** 软删除：移入回收站，30 天内可恢复 */
router.delete('/:id', async (req, res, next) => {
  try {
    const removed = await mutateDb((db) => {
      const resume = db.resumes.find(
        (item) => item.id === req.params.id && item.userId === req.userId && !item.deletedAt,
      );
      if (!resume) return false;
      const now = new Date().toISOString();
      resume.deletedAt = now;
      resume.updatedAt = now;
      return true;
    });

    if (!removed) return res.status(404).json({ error: '简历不存在或无权访问' });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

router.post('/:id/restore', async (req, res, next) => {
  try {
    const restored = await mutateDb((db) => {
      const resume = db.resumes.find(
        (item) => item.id === req.params.id && item.userId === req.userId && item.deletedAt,
      );
      if (!resume) return null;
      resume.deletedAt = null;
      resume.updatedAt = new Date().toISOString();
      return resume;
    });

    if (!restored) return res.status(404).json({ error: '回收站里没有这份简历' });
    return res.json({
      resume: {
        ...restored,
        template: normalizeTemplate(restored.template),
        accent: normalizeAccent(restored.accent),
        data: normalizeResumeData(restored.data),
      },
    });
  } catch (error) {
    return next(error);
  }
});

/** 彻底删除（不可恢复） */
router.delete('/:id/purge', async (req, res, next) => {
  try {
    const removed = await mutateDb((db) => {
      const index = db.resumes.findIndex(
        (item) => item.id === req.params.id && item.userId === req.userId,
      );
      if (index === -1) return false;
      db.resumes.splice(index, 1);
      return true;
    });

    if (!removed) return res.status(404).json({ error: '简历不存在或无权访问' });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

export default router;
