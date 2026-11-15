import { Router } from 'express';
import { repo } from '../data/index.js';
import { authenticate } from '../middleware/auth.js';
import { fullName, loadLookup } from '../services/lookup.js';
import { asyncHandler } from '../utils/http.js';
import { leaveBalance } from './leaves.js';

const router = Router();
router.use(authenticate);

const TYPE_LABEL = { annual: 'ลาพักร้อน', sick: 'ลาป่วย', personal: 'ลากิจ' };
const MONTHS_TH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

router.get('/', asyncHandler(async (req, res) => {
  const isManager = ['admin', 'hr'].includes(req.user.role);
  const [lk, leaveRequests, recent, myBalance] = await Promise.all([
    loadLookup(),
    repo.leaves.list(),
    repo.activity.query({ userId: isManager ? undefined : req.user.id, page: 1, pageSize: 8 }),
    leaveBalance(req.user.employeeId),
  ]);
  const { employees, departments } = lk;

  const today = new Date().toISOString().slice(0, 10);
  const current = employees.filter((e) => e.status !== 'resigned');

  const onLeaveToday = leaveRequests.filter((l) => l.status === 'approved' && l.startDate <= today && l.endDate >= today);
  const thisMonth = today.slice(0, 7);

  const summary = {
    totalEmployees: current.length,
    activeEmployees: employees.filter((e) => e.status === 'active').length,
    onLeave: onLeaveToday.length,
    departments: departments.length,
    pendingLeaves: leaveRequests.filter((l) => l.status === 'pending').length,
    newHiresThisMonth: employees.filter((e) => e.hireDate.slice(0, 7) === thisMonth).length,
    resigned: employees.filter((e) => e.status === 'resigned').length,
  };

  const byDepartment = departments
    .map((d) => ({ id: d.id, code: d.code, name: d.name, count: current.filter((e) => e.departmentId === d.id).length }))
    .sort((a, b) => b.count - a.count);

  const byStatus = [
    { key: 'active', label: 'ทำงานปกติ', count: employees.filter((e) => e.status === 'active').length },
    { key: 'on_leave', label: 'ลางาน', count: employees.filter((e) => e.status === 'on_leave').length },
    { key: 'resigned', label: 'ลาออก', count: employees.filter((e) => e.status === 'resigned').length },
  ];

  const byGender = [
    { key: 'male', label: 'ชาย', count: current.filter((e) => e.gender === 'male').length },
    { key: 'female', label: 'หญิง', count: current.filter((e) => e.gender === 'female').length },
    { key: 'other', label: 'อื่นๆ', count: current.filter((e) => !['male', 'female'].includes(e.gender)).length },
  ].filter((g) => g.count > 0);

  // จำนวนพนักงานสะสม 12 เดือนล่าสุด
  const headcountTrend = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - i);
    const ym = d.toISOString().slice(0, 7);
    headcountTrend.push({
      month: `${MONTHS_TH[d.getMonth()]} ${String(d.getFullYear() + 543).slice(2)}`,
      headcount: employees.filter((e) => e.hireDate.slice(0, 7) <= ym).length,
      hires: employees.filter((e) => e.hireDate.slice(0, 7) === ym).length,
    });
  }

  const leaveByType = Object.keys(TYPE_LABEL).map((type) => ({
    type,
    label: TYPE_LABEL[type],
    days: leaveRequests.filter((l) => l.type === type && l.status === 'approved').reduce((s, l) => s + l.days, 0),
  }));

  const whoIsOut = onLeaveToday.map((l) => {
    const emp = lk.findEmployee(l.employeeId);
    return { id: l.id, employeeName: fullName(emp), position: emp?.position, type: l.type, typeLabel: TYPE_LABEL[l.type], endDate: l.endDate };
  });

  const newcomers = employees
    .filter((e) => e.status === 'active')
    .sort((a, b) => b.hireDate.localeCompare(a.hireDate))
    .slice(0, 5)
    .map((e) => ({ id: e.id, fullName: fullName(e), position: e.position, hireDate: e.hireDate, departmentId: e.departmentId }));

  const response = { summary, byDepartment, byStatus, byGender, headcountTrend, leaveByType, recentActivity: recent.data, whoIsOut, newcomers };

  if (isManager) {
    const payroll = departments.map((d) => ({
      code: d.code,
      name: d.name,
      total: employees.filter((e) => e.departmentId === d.id && e.status !== 'resigned').reduce((s, e) => s + (e.salary || 0), 0),
    }));
    response.payroll = { total: payroll.reduce((s, p) => s + p.total, 0), byDepartment: payroll };
  }

  // ข้อมูลส่วนตัวสำหรับทุก role
  response.me = {
    leaveBalance: myBalance,
    myPendingLeaves: leaveRequests.filter((l) => l.employeeId === req.user.employeeId && l.status === 'pending').length,
  };

  res.json(response);
}));

export default router;
