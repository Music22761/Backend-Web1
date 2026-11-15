import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { repo } from '../data/index.js';
import { authenticate } from '../middleware/auth.js';
import { logActivity, logAudit } from '../services/logService.js';
import { loadLookup } from '../services/lookup.js';
import { asyncHandler, HttpError, requireFields } from '../utils/http.js';

const router = Router();

async function profileOf(user) {
  const lk = await loadLookup();
  const emp = lk.findEmployee(user.employeeId);
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    lastLoginAt: user.lastLoginAt,
    employee: emp ? lk.employeeView(emp) : null,
  };
}

router.post('/login', asyncHandler(async (req, res) => {
  requireFields(req.body, ['email', 'password']);
  const email = String(req.body.email).trim().toLowerCase();
  const user = await repo.users.getByEmail(email);

  const ok = user && (await bcrypt.compare(String(req.body.password), user.passwordHash));
  if (!ok) {
    await logActivity(req, { userId: user?.id ?? null, action: 'LOGIN_FAILED', module: 'auth', description: `เข้าสู่ระบบไม่สำเร็จ (${email})` });
    throw new HttpError(401, 'อีเมลหรือรหัสผ่านไม่ถูกต้อง');
  }
  if (!user.isActive) {
    await logActivity(req, { userId: user.id, action: 'LOGIN_BLOCKED', module: 'auth', description: 'พยายามเข้าสู่ระบบด้วยบัญชีที่ถูกระงับ' });
    throw new HttpError(403, 'บัญชีนี้ถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ');
  }

  const updated = await repo.users.update(user.id, { lastLoginAt: new Date().toISOString() });
  const token = jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
  await logActivity(req, { userId: user.id, action: 'LOGIN', module: 'auth', description: 'เข้าสู่ระบบ' });
  res.json({ token, user: await profileOf(updated) });
}));

router.post('/logout', authenticate, asyncHandler(async (req, res) => {
  await logActivity(req, { action: 'LOGOUT', module: 'auth', description: 'ออกจากระบบ' });
  res.json({ message: 'ออกจากระบบแล้ว' });
}));

router.get('/me', authenticate, asyncHandler(async (req, res) => {
  res.json(await profileOf(await repo.users.get(req.user.id)));
}));

router.put('/password', authenticate, asyncHandler(async (req, res) => {
  requireFields(req.body, ['currentPassword', 'newPassword']);
  const user = await repo.users.get(req.user.id);
  if (!(await bcrypt.compare(String(req.body.currentPassword), user.passwordHash))) {
    throw new HttpError(400, 'รหัสผ่านปัจจุบันไม่ถูกต้อง');
  }
  if (String(req.body.newPassword).length < 8) throw new HttpError(400, 'รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร');
  await repo.users.update(user.id, { passwordHash: await bcrypt.hash(String(req.body.newPassword), 10) });
  await logActivity(req, { action: 'CHANGE_PASSWORD', module: 'auth', description: 'เปลี่ยนรหัสผ่าน' });
  await logAudit(req, { action: 'UPDATE', entityType: 'user', entityId: user.id, oldValues: { password: '********' }, newValues: { password: '******** (changed)' } });
  res.json({ message: 'เปลี่ยนรหัสผ่านเรียบร้อย' });
}));

export default router;
