import { Router } from 'express';
import { repo } from '../data/index.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { asyncHandler, pageParams } from '../utils/http.js';

const router = Router();
router.use(authenticate);

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const dateOrUndef = (v) => (DATE_RE.test(String(v || '')) ? String(v) : undefined);
const strOrUndef = (v) => (v ? String(v) : undefined);

// Activity log — Admin/HR เห็นทั้งหมด, Employee เห็นเฉพาะของตัวเอง
// GET /api/logs/activity?search=&module=&action=&userId=&from=&to=&page=
router.get('/activity', asyncHandler(async (req, res) => {
  const seeAll = ['admin', 'hr'].includes(req.user.role);
  const { search, module, action, userId, from, to } = req.query;
  res.json(await repo.activity.query({
    userId: seeAll ? Number(userId) || undefined : req.user.id,
    module: strOrUndef(module),
    action: strOrUndef(action),
    from: dateOrUndef(from),
    to: dateOrUndef(to),
    search: String(search || '').trim(),
    ...pageParams(req.query),
  }));
}));

// Audit log — Admin เท่านั้น
// GET /api/logs/audit?search=&entityType=&action=&from=&to=&page=
router.get('/audit', authorize('admin'), asyncHandler(async (req, res) => {
  const { search, entityType, action, from, to } = req.query;
  res.json(await repo.audit.query({
    entityType: strOrUndef(entityType),
    action: ['CREATE', 'UPDATE', 'DELETE'].includes(action) ? action : undefined,
    from: dateOrUndef(from),
    to: dateOrUndef(to),
    search: String(search || '').trim(),
    ...pageParams(req.query),
  }));
}));

export default router;
