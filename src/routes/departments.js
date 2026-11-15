import { Router } from 'express';
import { repo } from '../data/index.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { logActivity, logAudit } from '../services/logService.js';
import { fullName, loadLookup } from '../services/lookup.js';
import { asyncHandler, diff, HttpError, pick, requireFields } from '../utils/http.js';

const router = Router();
router.use(authenticate);

const EDITABLE = ['code', 'name', 'description', 'managerId', 'budget'];

function view(d, req, lk) {
  const members = lk.employees.filter((e) => e.departmentId === d.id && e.status !== 'resigned');
  const manager = lk.findEmployee(d.managerId);
  const out = {
    ...d,
    managerName: fullName(manager),
    managerPosition: manager?.position || null,
    employeeCount: members.length,
  };
  if (!['admin', 'hr'].includes(req.user.role)) delete out.budget;
  return out;
}

function validate(body, lk, currentId) {
  if (body.code !== undefined) {
    body.code = String(body.code).trim().toUpperCase();
    if (lk.departments.some((d) => d.code === body.code && d.id !== currentId)) throw new HttpError(409, 'รหัสแผนกนี้ถูกใช้แล้ว');
  }
  if (body.managerId !== undefined) {
    body.managerId = body.managerId === '' || body.managerId === null ? null : Number(body.managerId);
    if (body.managerId && !lk.findEmployee(body.managerId)) throw new HttpError(400, 'ไม่พบพนักงานที่เลือกเป็นหัวหน้า');
  }
  if (body.budget !== undefined) body.budget = Number(body.budget) || 0;
}

router.get('/', asyncHandler(async (req, res) => {
  const lk = await loadLookup();
  res.json(lk.departments.map((d) => view(d, req, lk)));
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const lk = await loadLookup();
  const d = lk.findDepartment(req.params.id);
  if (!d) throw new HttpError(404, 'ไม่พบแผนก');
  const members = lk.employees
    .filter((e) => e.departmentId === d.id)
    .map((e) => ({ id: e.id, employeeCode: e.employeeCode, fullName: fullName(e), position: e.position, status: e.status, email: e.email }));
  res.json({ ...view(d, req, lk), members });
}));

router.post('/', authorize('admin', 'hr'), asyncHandler(async (req, res) => {
  requireFields(req.body, ['code', 'name']);
  const lk = await loadLookup();
  const body = pick(req.body, EDITABLE);
  validate(body, lk);
  const d = await repo.departments.create({
    id: await repo.nextId('departments'),
    description: '',
    managerId: null,
    budget: 0,
    ...body,
    createdAt: new Date().toISOString(),
  });
  await logAudit(req, { action: 'CREATE', entityType: 'department', entityId: d.id, newValues: pick(d, EDITABLE) });
  await logActivity(req, { action: 'CREATE_DEPARTMENT', module: 'department', description: `สร้างแผนก ${d.code} - ${d.name}` });
  res.status(201).json(view(d, req, lk));
}));

router.put('/:id', authorize('admin', 'hr'), asyncHandler(async (req, res) => {
  const lk = await loadLookup();
  let d = lk.findDepartment(req.params.id);
  if (!d) throw new HttpError(404, 'ไม่พบแผนก');
  const body = pick(req.body, EDITABLE);
  validate(body, lk, d.id);
  const { oldValues, newValues, changed } = diff(d, body);
  if (changed) {
    d = await repo.departments.update(d.id, body);
    await logAudit(req, { action: 'UPDATE', entityType: 'department', entityId: d.id, oldValues, newValues });
    await logActivity(req, { action: 'UPDATE_DEPARTMENT', module: 'department', description: `แก้ไขแผนก ${d.code} (${Object.keys(newValues).join(', ')})` });
  }
  res.json(view(d, req, lk));
}));

router.delete('/:id', authorize('admin'), asyncHandler(async (req, res) => {
  const lk = await loadLookup();
  const d = lk.findDepartment(req.params.id);
  if (!d) throw new HttpError(404, 'ไม่พบแผนก');
  if (lk.employees.some((e) => e.departmentId === d.id)) {
    throw new HttpError(400, 'ไม่สามารถลบแผนกที่ยังมีพนักงานอยู่ กรุณาย้ายพนักงานก่อน');
  }
  await repo.departments.remove(d.id);
  await logAudit(req, { action: 'DELETE', entityType: 'department', entityId: d.id, oldValues: pick(d, EDITABLE) });
  await logActivity(req, { action: 'DELETE_DEPARTMENT', module: 'department', description: `ลบแผนก ${d.code} - ${d.name}` });
  res.status(204).end();
}));

export default router;
