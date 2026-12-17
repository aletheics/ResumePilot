import { Router, type Request, type Response } from 'express';
import { hashPassword, requireAuth, signToken, verifyPassword } from '../lib/auth.js';
import { mutateDb, readDb } from '../lib/db.js';
import { createGuestSampleResumeData, createId } from '../lib/resume.js';
import { checkRateLimit } from '../lib/shared-ai.js';
import type { PublicUser, Resume, UserRecord } from '../types.js';

const router = Router();

/** 登录 / 注册限流：同一来源每 10 分钟最多 30 次，防止公开部署后被批量撞库或刷注册 */
const AUTH_RATE_LIMIT = 30;
const AUTH_RATE_WINDOW_MS = 10 * 60 * 1000;

/** 反向代理后面取真实来源；直连时退回 socket 地址 */
function clientKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const raw = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  const first = raw?.split(',')[0]?.trim();
  return first || req.ip || req.socket.remoteAddress || 'unknown';
}

function rateLimited(req: Request, res: Response, scope: string): boolean {
  const result = checkRateLimit(`${scope}:${clientKey(req)}`, AUTH_RATE_LIMIT, AUTH_RATE_WINDOW_MS);
  if (result.ok) return false;
  res.setHeader('Retry-After', String(result.retryAfterSeconds));
  res.status(429).json({
    error: `请求过于频繁，请 ${Math.ceil(result.retryAfterSeconds / 60)} 分钟后再试`,
  });
  return true;
}

function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    avatar: user.avatar ?? '',
    isGuest: Boolean(user.isGuest),
    createdAt: user.createdAt,
  };
}

const GUEST_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const AVATAR_PATTERN = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_AVATAR_LENGTH = 600 * 1024; // 压缩后的头像 data URL 上限约 600KB

router.post('/register', async (req, res, next) => {
  try {
    if (rateLimited(req, res, 'register')) return;
    const name = String(req.body?.name ?? '').trim();
    const email = String(req.body?.email ?? '')
      .trim()
      .toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!name) return res.status(400).json({ error: '请填写昵称' });
    if (!EMAIL_PATTERN.test(email)) {
      return res.status(400).json({ error: '邮箱格式不正确' });
    }
    if (password.length < 6) return res.status(400).json({ error: '密码至少 6 位' });

    const created = await mutateDb((db) => {
      if (db.users.some((user) => user.email === email)) return null;
      const user: UserRecord = {
        id: createId('usr'),
        email,
        name,
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString(),
      };
      db.users.push(user);
      return user;
    });

    if (!created) return res.status(409).json({ error: '该邮箱已注册，请直接登录' });

    return res.status(201).json({ token: signToken(created.id), user: toPublicUser(created) });
  } catch (error) {
    return next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    if (rateLimited(req, res, 'login')) return;
    const email = String(req.body?.email ?? '')
      .trim()
      .toLowerCase();
    const password = String(req.body?.password ?? '');
    const db = await readDb();
    const user = db.users.find((item) => item.email === email);

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: '邮箱或密码不正确' });
    }

    return res.json({ token: signToken(user.id), user: toPublicUser(user) });
  } catch (error) {
    return next(error);
  }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const db = await readDb();
    const user = db.users.find((item) => item.id === req.userId);
    if (!user) return res.status(401).json({ error: '账号不存在' });
    return res.json({ user: toPublicUser(user) });
  } catch (error) {
    return next(error);
  }
});

/**
 * 游客模式（面向评审 / 新同学）：无需注册，一键创建临时游客账号并附带一份示例简历。
 * 游客账号不可用密码登录、不可修改密码，超过 7 天自动清理。
 */
router.post('/guest', async (_req, res, next) => {
  try {
    const now = Date.now();
    const nowIso = new Date(now).toISOString();
    const created = await mutateDb((db) => {
      // 顺手清理过期的游客数据，避免 db.json 越积越大
      const cutoff = now - GUEST_TTL_MS;
      const expired = new Set(
        db.users
          .filter((user) => user.isGuest && Date.parse(user.createdAt) < cutoff)
          .map((user) => user.id),
      );
      if (expired.size > 0) {
        db.users = db.users.filter((user) => !expired.has(user.id));
        db.resumes = db.resumes.filter((resume) => !expired.has(resume.userId));
        db.aiSettings = db.aiSettings.filter((item) => !expired.has(item.userId));
        db.applications = db.applications.filter((item) => !expired.has(item.userId));
        db.coverLetters = db.coverLetters.filter((item) => !expired.has(item.userId));
      }

      const user: UserRecord = {
        id: createId('usr'),
        email: `guest-${createId('g').slice(-10)}@guest.resumepilot.local`,
        name: '游客同学',
        passwordHash: hashPassword(createId('guestpw')),
        isGuest: true,
        createdAt: nowIso,
      };
      db.users.push(user);

      const resume: Resume = {
        id: createId('res'),
        userId: user.id,
        title: '示例简历 · 前端开发实习生',
        targetJob: '前端开发实习生',
        template: 'classic',
        accent: '#0E9F8E',
        data: createGuestSampleResumeData(),
        deletedAt: null,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      db.resumes.push(resume);
      return { user, resume };
    });

    return res.status(201).json({
      token: signToken(created.user.id),
      user: toPublicUser(created.user),
      resumeId: created.resume.id,
    });
  } catch (error) {
    return next(error);
  }
});

router.put('/profile', requireAuth, async (req, res, next) => {
  try {
    const hasName = req.body?.name !== undefined;
    const hasEmail = req.body?.email !== undefined;
    const hasAvatar = req.body?.avatar !== undefined;

    const name = hasName ? String(req.body.name ?? '').trim() : undefined;
    const email = hasEmail ? String(req.body.email ?? '').trim().toLowerCase() : undefined;
    const avatar = hasAvatar ? String(req.body.avatar ?? '') : undefined;

    if (hasName) {
      if (!name) return res.status(400).json({ error: '昵称不能为空' });
      if (name.length > 30) return res.status(400).json({ error: '昵称最多 30 个字符' });
    }
    if (hasEmail) {
      if (!EMAIL_PATTERN.test(email ?? '')) return res.status(400).json({ error: '邮箱格式不正确' });
    }
    if (hasAvatar && avatar) {
      if (!AVATAR_PATTERN.test(avatar)) {
        return res.status(400).json({ error: '头像格式不正确，请上传 JPG / PNG / WebP 图片' });
      }
      if (avatar.length > MAX_AVATAR_LENGTH) {
        return res.status(400).json({ error: '头像文件过大，请换一张更小的图片' });
      }
    }

    const updated = await mutateDb((db) => {
      const user = db.users.find((item) => item.id === req.userId);
      if (!user) return { error: '账号不存在', status: 401 as const };
      if (hasEmail && user.isGuest) {
        return {
          error: '游客模式不支持修改登录邮箱，注册正式账号后可设置',
          status: 400 as const,
        };
      }
      if (hasEmail && email && db.users.some((item) => item.email === email && item.id !== user.id)) {
        return { error: '该邮箱已被其他账号使用', status: 409 as const };
      }
      if (hasName && name) user.name = name;
      if (hasEmail && email) user.email = email;
      if (hasAvatar) user.avatar = avatar || '';
      return { user };
    });

    if ('error' in updated && updated.error) {
      return res.status(updated.status ?? 400).json({ error: updated.error });
    }
    return res.json({ user: toPublicUser(updated.user as UserRecord) });
  } catch (error) {
    return next(error);
  }
});

router.put('/password', requireAuth, async (req, res, next) => {
  try {
    const currentPassword = String(req.body?.currentPassword ?? '');
    const newPassword = String(req.body?.newPassword ?? '');

    if (!currentPassword) return res.status(400).json({ error: '请输入当前密码' });
    if (newPassword.length < 6) return res.status(400).json({ error: '新密码至少 6 位' });
    if (newPassword === currentPassword) {
      return res.status(400).json({ error: '新密码不能与当前密码相同' });
    }

    const result = await mutateDb((db) => {
      const user = db.users.find((item) => item.id === req.userId);
      if (!user) return 'missing' as const;
      if (user.isGuest) return 'guest' as const;
      if (!verifyPassword(currentPassword, user.passwordHash)) return 'wrong' as const;
      user.passwordHash = hashPassword(newPassword);
      return 'ok' as const;
    });

    if (result === 'missing') return res.status(401).json({ error: '账号不存在' });
    if (result === 'guest') {
      return res.status(400).json({ error: '游客模式无需修改密码，注册正式账号后再设置密码' });
    }
    if (result === 'wrong') return res.status(400).json({ error: '当前密码不正确' });
    return res.json({ ok: true });
  } catch (error) {
    return next(error);
  }
});

export default router;
