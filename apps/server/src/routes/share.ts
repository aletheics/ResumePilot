import { Router } from 'express';
import { randomBytes } from 'node:crypto';
import { readDb } from '../lib/db.js';
import { normalizeAccent, normalizeResumeData, normalizeTemplate } from '../lib/resume.js';

/**
 * 公开分享：/r/<token> 不需要登录，任何人只读查看一份简历。
 * 分享由简历所有者显式开启，关闭后旧链接立刻失效。
 */
const router = Router();

/** 32 位小写十六进制，足够随机且 URL 友好 */
export function createShareToken(): string {
  return randomBytes(16).toString('hex');
}

router.get('/:token', async (req, res, next) => {
  try {
    const token = String(req.params.token ?? '').trim();
    if (!/^[a-f0-9]{32}$/.test(token)) {
      return res.status(404).json({ error: '分享链接无效或已关闭' });
    }
    const db = await readDb();
    const resume = db.resumes.find((item) => item.shareToken === token && !item.deletedAt);
    if (!resume) return res.status(404).json({ error: '分享链接无效或已关闭' });

    return res.json({
      resume: {
        title: resume.title,
        targetJob: resume.targetJob,
        template: normalizeTemplate(resume.template),
        accent: normalizeAccent(resume.accent),
        data: normalizeResumeData(resume.data),
        updatedAt: resume.updatedAt,
      },
    });
  } catch (error) {
    return next(error);
  }
});

/** 给分享页生成 OG 标签用的元信息（服务端注入 index.html，链接预览不依赖前端 JS） */
export async function sharePreviewMeta(token: string) {
  const db = await readDb();
  const resume = db.resumes.find((item) => item.shareToken === token && !item.deletedAt);
  if (!resume) return null;
  const data = normalizeResumeData(resume.data);
  const name = data.basics.name?.trim();
  const role = (data.basics.jobTitle || resume.targetJob).trim();
  const title = [name, role].filter(Boolean).join(' · ') || resume.title || 'ResumePilot 简历';
  return {
    title,
    description: `${name || '一位同学'}用 ResumePilot 制作的简历${role ? `，目标岗位：${role}` : ''}。`,
  };
}

export default router;
