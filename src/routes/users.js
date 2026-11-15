// จัดการบัญชีผู้ใช้ (Admin เท่านั้น)
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { ROLES } from '../config.js';
import { repo } from '../data/index.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { logActivity, logAudit } from '../services/logService.js';
import { fullName, loadLookup } from '../services/lookup.js';
import { asyncHandler, HttpError, requireFields } from '../utils/http.js';

const router = Router();
router.use(authenticate, authorize('admin'));

const ROLE_VALUES = Object.values(ROLES);

function view(u, lk) {
  const emp = lk.findEmployee(u.employeeId);
  return {
    id: u.id,
    email: u.email,
    role: u.role,
    isActive: u.isActive,
    lastLoginAt: u.lastLoginAt,
    employeeId: u.employeeId,
    employeeName: fullName(emp),
    employeeCode: emp?.employeeCode || null,
    position: emp?.position || null,
    departmentName: lk.findDepartment(emp?.departmentId)?.name || null,
  };
}

async function findUser(id) {
  const u = await repo.users.get(id);
  if (!u) throw new HttpError(404, 'ไม่พบบัญชีผู้ใช้');
  return u;
}

router.get('/', asyncHandler(async (_req, res) => {
  const lk = await loadLookup();
  res.json(lk.users.map((u) => view(u, lk)));
}));

// สร้างบัญชีให้พนักงานที่ยังไม่มีบัญชี
router.post('/', asyncHandler(async (req, res) => {
  requireFields(req.body, ['employeeId', 'role', 'password']);
  const lk = await loadLookup();
  const emp = lk.findEmployee(req.body.employeeId);
  if (!emp) throw new HttpError(400, 'ไม่พบพนักงาน');
  if (lk.users.some((u) => u.employeeId === emp.id)) throw new HttpError(409, 'พนักงานคนนี้มีบัญชีอยู่แล้ว');
  if (!ROLE_VALUES.includes(req.body.role)) throw new HttpError(400, 'สิทธิ์ไม่ถูกต้อง');
  if (String(req.body.password).length < 8) throw new HttpError(400, 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร');

  const u = await repo.users.create({
    id: await repo.nextId('users'),
    employeeId: emp.id,
    email: emp.email,
    passwordHash: await bcrypt.hash(String(req.body.password), 10),
    role: req.body.role,
    isActive: true,
    lastLoginAt: null,
  });
  await logAudit(req, { action: 'CREATE', entityType: 'user', entityId: u.id, newValues: { email: u.email, role: u.role, isActive: true } });
  await logActivity(req, { action: 'CREATE_USER', module: 'user', description: `สร้างบัญชีผู้ใช้ ${u.email} (${u.role})` });
  res.status(201).json(view(u, lk));
}));

router.patch('/:id', asyncHandler(async (req, res) => {
  let u = await findUser(req.params.id);
  if (u.id === req.user.id) throw new HttpError(400, 'ไม่สามารถแก้ไขสิทธิ์หรือสถานะของบัญชีตัวเองได้');
  const oldValues = {};
  const newValues = {};
  if (req.body.role !== undefined && req.body.role !== u.role) {
    if (!ROLE_VALUES.includes(req.body.role)) throw new HttpError(400, 'สิทธิ์ไม่ถูกต้อง');
    oldValues.role = u.role; newValues.role = req.body.role;
  }
  if (req.body.isActive !== undefined && Boolean(req.body.isActive) !== u.isActive) {
    oldValues.isActive = u.isActive; newValues.isActive = Boolean(req.body.isActive);
  }
  if (Object.keys(newValues).length) {
    u = await repo.users.update(u.id, newValues);
    await logAudit(req, { action: 'UPDATE', entityType: 'user', entityId: u.id, oldValues, newValues });
    const parts = [];
    if ('role' in newValues) parts.push(`เปลี่ยนสิทธิ์เป็น ${newValues.role}`);
    if ('isActive' in newValues) parts.push(newValues.isActive ? 'เปิดใช้งานบัญชี' : 'ระงับบัญชี');
    await logActivity(req, { action: 'UPDATE_USER', module: 'user', description: `${parts.join(', ')} — ${u.email}` });
  }
  res.json(view(u, await loadLookup()));
}));

router.post('/:id/reset-password', asyncHandler(async (req, res) => {
  const u = await findUser(req.params.id);
  requireFields(req.body, ['password']);
  if (String(req.body.password).length < 8) throw new HttpError(400, 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร');
  await repo.users.update(u.id, { passwordHash: await bcrypt.hash(String(req.body.password), 10) });
  await logAudit(req, { action: 'UPDATE', entityType: 'user', entityId: u.id, oldValues: { password: '********' }, newValues: { password: '******** (reset)' } });
  await logActivity(req, { action: 'RESET_PASSWORD', module: 'user', description: `รีเซ็ตรหัสผ่านของ ${u.email}` });
  res.json({ message: 'รีเซ็ตรหัสผ่านเรียบร้อย' });
}));

export default router;
