import { Router } from 'express';
import { requireAuth } from '../lib/auth.js';
import { mutateDb, readDb } from '../lib/db.js';
import { createId } from '../lib/resume.js';
import type { CoverLetterRecord } from '../types.js';

const router = Router();

router.use(requireAuth);

function trimmed(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function pickFields(body: Record<string, unknown>) {
  return {
    title: trimmed(body.title),
    company: trimmed(body.company),
    role: trimmed(body.role),
    content: typeof body.content === 'string' ? body.content : '',
  };
}

router.get('/', async (req, res, next) => {
  try {
    const db = await readDb();
    const items = db.coverLetters
      .filter((item) => item.userId === req.userId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return res.json({ items });
  } catch (error) {
    return next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const fields = pickFields((req.body ?? {}) as Record<string, unknown>);
    const now = new Date().toISOString();
    const letter = await mutateDb((db) => {
      const created: CoverLetterRecord = {
        id: createId('ltr'),
        userId: req.userId as string,
        title: fields.title || '未命名求职信',
        company: fields.company,
        role: fields.role,
        content: fields.content,
        createdAt: now,
        updatedAt: now,
      };
      db.coverLetters.push(created);
      return created;
    });
    return res.status(201).json({ letter });
  } catch (error) {
    return next(error);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const updated = await mutateDb((db) => {
      const letter = db.coverLetters.find(
        (item) => item.id === req.params.id && item.userId === req.userId,
      );
      if (!letter) return null;
      const merged = pickFields({ ...letter, ...body });
      letter.title = merged.title || letter.title;
      letter.company = merged.company;
      letter.role = merged.role;
      letter.content = merged.content;
      letter.updatedAt = new Date().toISOString();
      return letter;
    });
    if (!updated) return res.status(404).json({ error: '求职信不存在或无权访问' });
    return res.json({ letter: updated });
  } catch (error) {
    return next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const removed = await mutateDb((db) => {
      const index = db.coverLetters.findIndex(
        (item) => item.id === req.params.id && item.userId === req.userId,
      );
      if (index === -1) return false;
      db.coverLetters.splice(index, 1);
      return true;
    });
    if (!removed) return res.status(404).json({ error: '求职信不存在或无权访问' });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

export default router;
