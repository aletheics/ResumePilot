import { Router } from 'express';
import { hashPassword, requireAuth, signToken, verifyPassword } from '../lib/auth.js';
import { mutateDb, readDb } from '../lib/db.js';
import { createId } from '../lib/resume.js';
import type { PublicUser, UserRecord } from '../types.js';

const router = Router();

function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    avatar: user.avatar ?? '',
    createdAt: user.createdAt,
  };
}

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const AVATAR_PATTERN = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_AVATAR_LENGTH = 600 * 1024; // 压缩后的头像 data URL 上限约 600KB

router.post('/register', async (req, res, next) => {
  try {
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
      if (!verifyPassword(currentPassword, user.passwordHash)) return 'wrong' as const;
      user.passwordHash = hashPassword(newPassword);
      return 'ok' as const;
    });

    if (result === 'missing') return res.status(401).json({ error: '账号不存在' });
    if (result === 'wrong') return res.status(400).json({ error: '当前密码不正确' });
    return res.json({ ok: true });
  } catch (error) {
    return next(error);
  }
});

export default router;
