import { Router } from 'express';
import { repo } from '../data/index.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { logActivity, logAudit } from '../services/logService.js';
import { loadLookup } from '../services/lookup.js';
import { asyncHandler, diff, HttpError, paginate, pick, requireFields } from '../utils/http.js';

const router = Router();
router.use(authenticate);

const EDITABLE = ['firstName', 'lastName', 'email', 'phone', 'position', 'departmentId', 'salary', 'hireDate', 'status', 'gender'];
const STATUSES = ['active', 'on_leave', 'resigned'];

const canSeeSalary = (req) => ['admin', 'hr'].includes(req.user.role);

function validate(body, lk, currentId) {
  if (body.departmentId !== undefined) {
    body.departmentId = Number(body.departmentId);
    if (!lk.findDepartment(body.departmentId)) throw new HttpError(400, 'ไม่พบแผนกที่เลือก');
  }
  if (body.salary !== undefined) {
    body.salary = Number(body.salary);
    if (Number.isNaN(body.salary) || body.salary < 0) throw new HttpError(400, 'เงินเดือนไม่ถูกต้อง');
  }
  if (body.status !== undefined && !STATUSES.includes(body.status)) throw new HttpError(400, 'สถานะไม่ถูกต้อง');
  if (body.email !== undefined) {
    body.email = String(body.email).trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(body.email)) throw new HttpError(400, 'รูปแบบอีเมลไม่ถูกต้อง');
    if (lk.employees.some((e) => e.email.toLowerCase() === body.email && e.id !== currentId)) {
      throw new HttpError(409, 'อีเมลนี้ถูกใช้แล้ว');
    }
  }
}

// GET /api/employees?search=&departmentId=&status=&page=&pageSize=
router.get('/', asyncHandler(async (req, res) => {
  const lk = await loadLookup();
  const { search = '', departmentId, status } = req.query;
  const q = String(search).trim().toLowerCase();
  let list = lk.employees
    .filter((e) => !departmentId || e.departmentId === Number(departmentId))
    .filter((e) => !status || e.status === status)
    .map((e) => lk.employeeView(e, { includeSalary: canSeeSalary(req) }));
  if (q) {
    list = list.filter((e) =>
      [e.fullName, e.email, e.employeeCode, e.position, e.departmentName].some((v) => v?.toLowerCase().includes(q)),
    );
  }
  list.sort((a, b) => a.employeeCode.localeCompare(b.employeeCode));
  res.json(paginate(list, req.query));
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const lk = await loadLookup();
  const emp = lk.findEmployee(req.params.id);
  if (!emp) throw new HttpError(404, 'ไม่พบพนักงาน');
  const isSelf = req.user.employeeId === emp.id;
  res.json(lk.employeeView(emp, { includeSalary: canSeeSalary(req) || isSelf }));
}));

router.post('/', authorize('admin', 'hr'), asyncHandler(async (req, res) => {
  requireFields(req.body, ['firstName', 'lastName', 'email', 'position', 'departmentId', 'hireDate']);
  const lk = await loadLookup();
  const body = pick(req.body, EDITABLE);
  validate(body, lk);
  const id = await repo.nextId('employees');
  const now = new Date().toISOString();
  const emp = await repo.employees.create({
    id,
    employeeCode: `EMP${String(id).padStart(3, '0')}`,
    phone: '',
    salary: 0,
    status: 'active',
    gender: 'other',
    ...body,
    createdAt: now,
    updatedAt: now,
  });
  await logAudit(req, { action: 'CREATE', entityType: 'employee', entityId: id, newValues: pick(emp, ['employeeCode', ...EDITABLE]) });
  await logActivity(req, { action: 'CREATE_EMPLOYEE', module: 'employee', description: `เพิ่มพนักงานใหม่ ${emp.employeeCode} ${emp.firstName} ${emp.lastName}` });
  res.status(201).json(lk.employeeView(emp));
}));

router.put('/:id', authorize('admin', 'hr'), asyncHandler(async (req, res) => {
  const lk = await loadLookup();
  let emp = lk.findEmployee(req.params.id);
  if (!emp) throw new HttpError(404, 'ไม่พบพนักงาน');
  const body = pick(req.body, EDITABLE);
  validate(body, lk, emp.id);
  const { oldValues, newValues, changed } = diff(emp, body);
  if (changed) {
    emp = await repo.employees.update(emp.id, { ...body, updatedAt: new Date().toISOString() });
    // sync อีเมลไปยังบัญชีผู้ใช้ที่ผูกอยู่
    const u = lk.users.find((x) => x.employeeId === emp.id);
    if (u && newValues.email) await repo.users.update(u.id, { email: newValues.email });
    await logAudit(req, { action: 'UPDATE', entityType: 'employee', entityId: emp.id, oldValues, newValues });
    await logActivity(req, { action: 'UPDATE_EMPLOYEE', module: 'employee', description: `แก้ไขข้อมูลพนักงาน ${emp.employeeCode} (${Object.keys(newValues).join(', ')})` });
  }
  res.json(lk.employeeView(emp));
}));

router.delete('/:id', authorize('admin', 'hr'), asyncHandler(async (req, res) => {
  const lk = await loadLookup();
  const emp = lk.findEmployee(req.params.id);
  if (!emp) throw new HttpError(404, 'ไม่พบพนักงาน');
  if (emp.id === req.user.employeeId) throw new HttpError(400, 'ไม่สามารถลบข้อมูลของตัวเองได้');
  // พนักงานที่มีบัญชีผู้ใช้มีประวัติใน log ผูกอยู่ (audit log แก้ไม่ได้) จึงห้ามลบ
  if (lk.users.some((u) => u.employeeId === emp.id)) {
    throw new HttpError(400, 'พนักงานคนนี้มีบัญชีผู้ใช้ ไม่สามารถลบได้ — ให้เปลี่ยนสถานะเป็น "ลาออก" และระงับบัญชีแทน');
  }
  await repo.employees.remove(emp.id);
  await logAudit(req, { action: 'DELETE', entityType: 'employee', entityId: emp.id, oldValues: pick(emp, ['employeeCode', ...EDITABLE]) });
  await logActivity(req, { action: 'DELETE_EMPLOYEE', module: 'employee', description: `ลบพนักงาน ${emp.employeeCode} ${emp.firstName} ${emp.lastName}` });
  res.status(204).end();
}));

export default router;
