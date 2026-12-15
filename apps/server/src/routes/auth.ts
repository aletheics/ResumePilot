import { Router } from 'express';
import { hashPassword, requireAuth, signToken, verifyPassword } from '../lib/auth.js';
import { mutateDb, readDb } from '../lib/db.js';
import { createId } from '../lib/resume.js';
import type { PublicUser, UserRecord } from '../types.js';

const router = Router();

function toPublicUser(user: UserRecord): PublicUser {
  return { id: user.id, email: user.email, name: user.name };
}

router.post('/register', async (req, res, next) => {
  try {
    const name = String(req.body?.name ?? '').trim();
    const email = String(req.body?.email ?? '')
      .trim()
      .toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!name) return res.status(400).json({ error: '请填写昵称' });
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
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

export default router;
