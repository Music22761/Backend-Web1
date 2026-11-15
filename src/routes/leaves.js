import { Router } from 'express';
import { repo } from '../data/index.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { logActivity, logAudit } from '../services/logService.js';
import { fullName, loadLookup } from '../services/lookup.js';
import { asyncHandler, HttpError, paginate, requireFields } from '../utils/http.js';

const router = Router();
router.use(authenticate);

const TYPE_LABEL = { annual: 'ลาพักร้อน', sick: 'ลาป่วย', personal: 'ลากิจ' };
const TYPES = Object.keys(TYPE_LABEL);
const isManager = (req) => ['admin', 'hr'].includes(req.user.role);

function view(l, lk) {
  const emp = lk.findEmployee(l.employeeId);
  return {
    ...l,
    employeeName: fullName(emp),
    employeeCode: emp?.employeeCode,
    departmentName: lk.findDepartment(emp?.departmentId)?.name || null,
    reviewer: l.reviewedBy ? lk.userSummary(l.reviewedBy) : null,
  };
}

const countDays = (start, end) => Math.round((new Date(end) - new Date(start)) / 86400000) + 1;

// สรุปวันลาคงเหลือของพนักงาน (นับเฉพาะปีปัจจุบัน)
export async function leaveBalance(employeeId) {
  const [leaves, quota] = await Promise.all([repo.leaves.listByEmployee(employeeId), repo.quota.get()]);
  const year = new Date().getFullYear();
  return TYPES.map((type) => {
    const mine = leaves.filter((l) => l.type === type && new Date(l.startDate).getFullYear() === year);
    const used = mine.filter((l) => l.status === 'approved').reduce((s, l) => s + l.days, 0);
    const pending = mine.filter((l) => l.status === 'pending').reduce((s, l) => s + l.days, 0);
    const q = quota[type] ?? 0;
    return { type, label: TYPE_LABEL[type], quota: q, used, pending, remaining: q - used };
  });
}

// GET /api/leaves?scope=mine|all&status=&type=
router.get('/', asyncHandler(async (req, res) => {
  const { status, type } = req.query;
  const scope = isManager(req) && req.query.scope === 'all' ? 'all' : 'mine';
  const [lk, leaves] = await Promise.all([
    loadLookup(),
    scope === 'all' ? repo.leaves.list() : repo.leaves.listByEmployee(req.user.employeeId),
  ]);
  const list = leaves
    .filter((l) => !status || l.status === status)
    .filter((l) => !type || l.type === type)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((l) => view(l, lk));
  res.json(paginate(list, req.query));
}));

router.get('/balance', asyncHandler(async (req, res) => {
  res.json(await leaveBalance(req.user.employeeId));
}));

router.post('/', asyncHandler(async (req, res) => {
  requireFields(req.body, ['type', 'startDate', 'endDate', 'reason']);
  const { type, startDate, endDate, reason } = req.body;
  if (!TYPES.includes(type)) throw new HttpError(400, 'ประเภทการลาไม่ถูกต้อง');
  const days = countDays(startDate, endDate);
  if (!(days >= 1)) throw new HttpError(400, 'วันสิ้นสุดต้องไม่ก่อนวันเริ่มต้น');

  const bal = (await leaveBalance(req.user.employeeId)).find((b) => b.type === type);
  if (days > bal.remaining - bal.pending) {
    throw new HttpError(400, `วัน${TYPE_LABEL[type]}คงเหลือไม่พอ (เหลือ ${bal.remaining - bal.pending} วัน)`);
  }
  const mine = await repo.leaves.listByEmployee(req.user.employeeId);
  const overlap = mine.some(
    (l) => l.status !== 'rejected' && l.status !== 'cancelled' && !(endDate < l.startDate || startDate > l.endDate),
  );
  if (overlap) throw new HttpError(409, 'ช่วงวันที่ซ้อนกับคำขอลาที่มีอยู่แล้ว');

  const leave = await repo.leaves.create({
    id: await repo.nextId('leaveRequests'),
    employeeId: req.user.employeeId,
    type, startDate, endDate, days,
    reason: String(reason).trim(),
    status: 'pending',
    reviewedBy: null,
    reviewedAt: null,
    createdAt: new Date().toISOString(),
  });
  await logAudit(req, { action: 'CREATE', entityType: 'leave_request', entityId: leave.id, newValues: { type, startDate, endDate, days, status: 'pending' } });
  await logActivity(req, { action: 'CREATE_LEAVE', module: 'leave', description: `ส่งคำขอ${TYPE_LABEL[type]} ${days} วัน (${startDate} ถึง ${endDate})` });
  res.status(201).json(view(leave, await loadLookup()));
}));

async function changeStatus(req, res, leave, status, verb) {
  const old = leave.status;
  const patch = { status, reviewedBy: req.user.id, reviewedAt: new Date().toISOString() };
  if (req.body?.note) patch.reviewNote = String(req.body.note);
  const updated = await repo.leaves.update(leave.id, patch);

  // ถ้าอนุมัติลาที่ครอบคลุมวันนี้ ให้ปรับสถานะพนักงานเป็น on_leave
  const lk = await loadLookup();
  const today = new Date().toISOString().slice(0, 10);
  const emp = lk.findEmployee(leave.employeeId);
  if (status === 'approved' && emp && emp.status === 'active' && leave.startDate <= today && leave.endDate >= today) {
    await repo.employees.update(emp.id, { status: 'on_leave' });
  }

  await logAudit(req, { action: 'UPDATE', entityType: 'leave_request', entityId: leave.id, oldValues: { status: old }, newValues: { status } });
  await logActivity(req, { action: verb, module: 'leave', description: `${status === 'approved' ? 'อนุมัติ' : status === 'rejected' ? 'ไม่อนุมัติ' : 'ยกเลิก'}คำขอลา #${leave.id} ของ ${fullName(emp) || '-'}` });
  res.json(view(updated, lk));
}

async function findLeave(id) {
  const l = await repo.leaves.get(id);
  if (!l) throw new HttpError(404, 'ไม่พบคำขอลา');
  return l;
}

router.patch('/:id/approve', authorize('admin', 'hr'), asyncHandler(async (req, res) => {
  const l = await findLeave(req.params.id);
  if (l.status !== 'pending') throw new HttpError(400, 'คำขอนี้ได้รับการพิจารณาแล้ว');
  if (l.employeeId === req.user.employeeId) throw new HttpError(400, 'ไม่สามารถอนุมัติคำขอของตัวเองได้');
  await changeStatus(req, res, l, 'approved', 'APPROVE_LEAVE');
}));

router.patch('/:id/reject', authorize('admin', 'hr'), asyncHandler(async (req, res) => {
  const l = await findLeave(req.params.id);
  if (l.status !== 'pending') throw new HttpError(400, 'คำขอนี้ได้รับการพิจารณาแล้ว');
  if (l.employeeId === req.user.employeeId) throw new HttpError(400, 'ไม่สามารถพิจารณาคำขอของตัวเองได้');
  await changeStatus(req, res, l, 'rejected', 'REJECT_LEAVE');
}));

router.patch('/:id/cancel', asyncHandler(async (req, res) => {
  const l = await findLeave(req.params.id);
  if (l.employeeId !== req.user.employeeId) throw new HttpError(403, 'ยกเลิกได้เฉพาะคำขอของตัวเอง');
  if (l.status !== 'pending') throw new HttpError(400, 'ยกเลิกได้เฉพาะคำขอที่รอพิจารณา');
  await changeStatus(req, res, l, 'cancelled', 'CANCEL_LEAVE');
}));

export default router;
