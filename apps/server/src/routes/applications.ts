import { Router } from 'express';
import { requireAuth } from '../lib/auth.js';
import { mutateDb, readDb } from '../lib/db.js';
import { createId } from '../lib/resume.js';
import type { ApplicationRecord, ApplicationStage } from '../types.js';

const router = Router();

router.use(requireAuth);

const STAGES: readonly ApplicationStage[] = [
  'wishlist',
  'applied',
  'screening',
  'interview',
  'offer',
  'closed',
];

function normalizeStage(value: unknown): ApplicationStage {
  return typeof value === 'string' && (STAGES as readonly string[]).includes(value)
    ? (value as ApplicationStage)
    : 'wishlist';
}

function asTrimmedString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function pickFields(body: Record<string, unknown>) {
  return {
    company: asTrimmedString(body.company),
    role: asTrimmedString(body.role),
    city: asTrimmedString(body.city),
    salary: asTrimmedString(body.salary),
    stage: normalizeStage(body.stage),
    appliedAt: asTrimmedString(body.appliedAt),
    deadline: asTrimmedString(body.deadline),
    jd: typeof body.jd === 'string' ? body.jd.trim() : '',
    resumeId: asTrimmedString(body.resumeId),
    notes: typeof body.notes === 'string' ? body.notes.trim() : '',
  };
}

router.get('/', async (req, res, next) => {
  try {
    const db = await readDb();
    const items = db.applications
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
    if (!fields.company && !fields.role) {
      return res.status(400).json({ error: '请至少填写公司名称或岗位名称' });
    }
    const now = new Date().toISOString();
    const application = await mutateDb((db) => {
      const created: ApplicationRecord = {
        id: createId('app'),
        userId: req.userId as string,
        ...fields,
        createdAt: now,
        updatedAt: now,
      };
      db.applications.push(created);
      return created;
    });
    return res.status(201).json({ application });
  } catch (error) {
    return next(error);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const updated = await mutateDb((db) => {
      const application = db.applications.find(
        (item) => item.id === req.params.id && item.userId === req.userId,
      );
      if (!application) return null;
      Object.assign(application, pickFields({ ...application, ...body }));
      application.updatedAt = new Date().toISOString();
      return application;
    });

    if (!updated) return res.status(404).json({ error: '投递记录不存在或无权访问' });
    return res.json({ application: updated });
  } catch (error) {
    return next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const removed = await mutateDb((db) => {
      const index = db.applications.findIndex(
        (item) => item.id === req.params.id && item.userId === req.userId,
      );
      if (index === -1) return false;
      db.applications.splice(index, 1);
      return true;
    });
    if (!removed) return res.status(404).json({ error: '投递记录不存在或无权访问' });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

export default router;
