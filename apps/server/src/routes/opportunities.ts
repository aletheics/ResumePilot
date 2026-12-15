import { Router } from 'express';
import { getOpportunities } from '../lib/opportunities.js';

const router = Router();

/** 公开接口：聚合合法公开来源的实习岗位（实时拉取 + 10 分钟内存缓存） */
router.get('/', async (req, res, next) => {
  try {
    const q = String(req.query.q ?? '').trim().slice(0, 40);
    const result = await getOpportunities({ q });
    res.json(result);
  } catch (error) {
    next(error);
  }
});

export default router;
