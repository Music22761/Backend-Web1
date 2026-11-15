// =============================================================
//  Mock data (in-memory) — โครงสร้างตรงกับ migration.sql (root)
//  เมื่อพร้อมต่อ PostgreSQL ให้เปลี่ยน services/* ไปใช้ query จริง
// =============================================================
import bcrypt from 'bcryptjs';

const DEMO_PASSWORD = 'password123';
const passwordHash = bcrypt.hashSync(DEMO_PASSWORD, 10);

const daysAgo = (n, hour = 9) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hour, Math.floor((n * 37) % 60), 0, 0);
  return d.toISOString();
};
const dateOnly = (iso) => iso.slice(0, 10);

export const departments = [
  { id: 1, code: 'EXEC', name: 'ผู้บริหาร', description: 'คณะผู้บริหารและวางแผนกลยุทธ์องค์กร', managerId: 1, budget: 5000000, createdAt: daysAgo(900) },
  { id: 2, code: 'HR', name: 'ทรัพยากรบุคคล', description: 'สรรหา พัฒนา และดูแลพนักงาน', managerId: 3, budget: 1800000, createdAt: daysAgo(900) },
  { id: 3, code: 'IT', name: 'เทคโนโลยีสารสนเทศ', description: 'พัฒนาระบบและดูแลโครงสร้างพื้นฐานไอที', managerId: 5, budget: 4200000, createdAt: daysAgo(880) },
  { id: 4, code: 'FIN', name: 'การเงินและบัญชี', description: 'บริหารการเงิน งบประมาณ และบัญชี', managerId: 9, budget: 2100000, createdAt: daysAgo(870) },
  { id: 5, code: 'MKT', name: 'การตลาด', description: 'วางแผนการตลาดและสื่อสารแบรนด์', managerId: 12, budget: 2600000, createdAt: daysAgo(800) },
  { id: 6, code: 'SALES', name: 'ฝ่ายขาย', description: 'ขายและดูแลลูกค้าองค์กร', managerId: 15, budget: 3000000, createdAt: daysAgo(780) },
  { id: 7, code: 'OPS', name: 'ปฏิบัติการ', description: 'บริหารงานปฏิบัติการและโลจิสติกส์', managerId: 19, budget: 2300000, createdAt: daysAgo(700) },
];

// [id, code, first, last, email, phone, position, deptId, salary, hireDaysAgo, status, gender]
const rawEmployees = [
  [1, 'EMP001', 'สมชาย', 'วงศ์ใหญ่', 'admin@company.com', '081-111-1001', 'Chief Executive Officer', 1, 250000, 1500, 'active', 'male'],
  [2, 'EMP002', 'วิภาวดี', 'ศรีสุข', 'vipawadee@company.com', '081-111-1002', 'Executive Assistant', 1, 45000, 1200, 'active', 'female'],
  [3, 'EMP003', 'กมลวรรณ', 'ใจดี', 'hr@company.com', '081-111-1003', 'HR Manager', 2, 85000, 1100, 'active', 'female'],
  [4, 'EMP004', 'ณัฐพล', 'มีสุข', 'nattapon@company.com', '081-111-1004', 'HR Officer', 2, 38000, 420, 'active', 'male'],
  [5, 'EMP005', 'ธนากร', 'เก่งกาจ', 'thanakorn@company.com', '081-111-1005', 'IT Manager', 3, 120000, 1000, 'active', 'male'],
  [6, 'EMP006', 'พิมพ์ชนก', 'แสงทอง', 'employee@company.com', '081-111-1006', 'Senior Developer', 3, 75000, 650, 'active', 'female'],
  [7, 'EMP007', 'อภิสิทธิ์', 'รุ่งเรือง', 'apisit@company.com', '081-111-1007', 'Frontend Developer', 3, 52000, 300, 'active', 'male'],
  [8, 'EMP008', 'ศิริพร', 'บุญมา', 'siriporn@company.com', '081-111-1008', 'QA Engineer', 3, 45000, 150, 'on_leave', 'female'],
  [9, 'EMP009', 'ประเสริฐ', 'ทองดี', 'prasert@company.com', '081-111-1009', 'Finance Manager', 4, 95000, 950, 'active', 'male'],
  [10, 'EMP010', 'จันทร์เพ็ญ', 'สว่างใจ', 'janpen@company.com', '081-111-1010', 'Accountant', 4, 42000, 500, 'active', 'female'],
  [11, 'EMP011', 'วีระ', 'กล้าหาญ', 'weera@company.com', '081-111-1011', 'Financial Analyst', 4, 48000, 90, 'active', 'male'],
  [12, 'EMP012', 'นภัสสร', 'ฟ้าใส', 'napatsorn@company.com', '081-111-1012', 'Marketing Manager', 5, 90000, 800, 'active', 'female'],
  [13, 'EMP013', 'ชยพล', 'พงษ์ไทย', 'chayapol@company.com', '081-111-1013', 'Content Creator', 5, 35000, 200, 'active', 'male'],
  [14, 'EMP014', 'อรอุมา', 'รักษ์ดี', 'onuma@company.com', '081-111-1014', 'Graphic Designer', 5, 40000, 60, 'active', 'female'],
  [15, 'EMP015', 'สุรชัย', 'ชนะชัย', 'surachai@company.com', '081-111-1015', 'Sales Director', 6, 110000, 750, 'active', 'male'],
  [16, 'EMP016', 'มาลัย', 'หอมจันทร์', 'malai@company.com', '081-111-1016', 'Account Executive', 6, 40000, 340, 'active', 'female'],
  [17, 'EMP017', 'ภานุวัฒน์', 'ศักดิ์ศรี', 'panuwat@company.com', '081-111-1017', 'Sales Executive', 6, 36000, 120, 'active', 'male'],
  [18, 'EMP018', 'ปิยะนุช', 'แก้วใส', 'piyanuch@company.com', '081-111-1018', 'Sales Executive', 6, 36000, 30, 'active', 'female'],
  [19, 'EMP019', 'เกียรติศักดิ์', 'มั่นคง', 'kiattisak@company.com', '081-111-1019', 'Operations Manager', 7, 88000, 690, 'active', 'male'],
  [20, 'EMP020', 'สุดารัตน์', 'เพชรงาม', 'sudarat@company.com', '081-111-1020', 'Logistics Coordinator', 7, 34000, 250, 'active', 'female'],
  [21, 'EMP021', 'ธีรวัฒน์', 'ปัญญาดี', 'teerawat@company.com', '081-111-1021', 'Warehouse Supervisor', 7, 38000, 400, 'resigned', 'male'],
  [22, 'EMP022', 'รัชนี', 'อ่อนหวาน', 'ratchanee@company.com', '081-111-1022', 'Backend Developer', 3, 58000, 15, 'active', 'female'],
];

export const employees = rawEmployees.map(
  ([id, employeeCode, firstName, lastName, email, phone, position, departmentId, salary, hire, status, gender]) => ({
    id, employeeCode, firstName, lastName, email, phone, position, departmentId, salary,
    hireDate: dateOnly(daysAgo(hire)), status, gender,
    createdAt: daysAgo(hire), updatedAt: daysAgo(Math.max(hire - 10, 0)),
  }),
);

// บัญชีผู้ใช้ (login) — แยกจากข้อมูลพนักงาน
export const users = [
  { id: 1, employeeId: 1, email: 'admin@company.com', passwordHash, role: 'admin', isActive: true, lastLoginAt: daysAgo(1) },
  { id: 2, employeeId: 3, email: 'hr@company.com', passwordHash, role: 'hr', isActive: true, lastLoginAt: daysAgo(0, 8) },
  { id: 3, employeeId: 6, email: 'employee@company.com', passwordHash, role: 'employee', isActive: true, lastLoginAt: daysAgo(2) },
  { id: 4, employeeId: 4, email: 'nattapon@company.com', passwordHash, role: 'hr', isActive: true, lastLoginAt: daysAgo(3) },
  { id: 5, employeeId: 7, email: 'apisit@company.com', passwordHash, role: 'employee', isActive: true, lastLoginAt: daysAgo(5) },
  { id: 6, employeeId: 10, email: 'janpen@company.com', passwordHash, role: 'employee', isActive: true, lastLoginAt: null },
  { id: 7, employeeId: 21, email: 'teerawat@company.com', passwordHash, role: 'employee', isActive: false, lastLoginAt: daysAgo(60) },
];

export const leaveRequests = [
  { id: 1, employeeId: 6, type: 'annual', startDate: dateOnly(daysAgo(-7)), endDate: dateOnly(daysAgo(-9)), days: 3, reason: 'พักผ่อนกับครอบครัว', status: 'pending', reviewedBy: null, reviewedAt: null, createdAt: daysAgo(1) },
  { id: 2, employeeId: 8, type: 'sick', startDate: dateOnly(daysAgo(2)), endDate: dateOnly(daysAgo(-2)), days: 5, reason: 'ผ่าตัดเล็ก ต้องพักฟื้น', status: 'approved', reviewedBy: 2, reviewedAt: daysAgo(2, 11), createdAt: daysAgo(3) },
  { id: 3, employeeId: 13, type: 'personal', startDate: dateOnly(daysAgo(-3)), endDate: dateOnly(daysAgo(-3)), days: 1, reason: 'ติดต่อราชการ', status: 'pending', reviewedBy: null, reviewedAt: null, createdAt: daysAgo(0, 10) },
  { id: 4, employeeId: 16, type: 'annual', startDate: dateOnly(daysAgo(20)), endDate: dateOnly(daysAgo(18)), days: 3, reason: 'ท่องเที่ยวต่างจังหวัด', status: 'approved', reviewedBy: 2, reviewedAt: daysAgo(25), createdAt: daysAgo(27) },
  { id: 5, employeeId: 7, type: 'sick', startDate: dateOnly(daysAgo(12)), endDate: dateOnly(daysAgo(12)), days: 1, reason: 'ไข้หวัด', status: 'approved', reviewedBy: 2, reviewedAt: daysAgo(12, 13), createdAt: daysAgo(12) },
  { id: 6, employeeId: 6, type: 'personal', startDate: dateOnly(daysAgo(40)), endDate: dateOnly(daysAgo(40)), days: 1, reason: 'ย้ายบ้าน', status: 'approved', reviewedBy: 2, reviewedAt: daysAgo(44), createdAt: daysAgo(45) },
  { id: 7, employeeId: 17, type: 'annual', startDate: dateOnly(daysAgo(-14)), endDate: dateOnly(daysAgo(-18)), days: 5, reason: 'กลับบ้านต่างจังหวัด', status: 'rejected', reviewedBy: 2, reviewedAt: daysAgo(4), createdAt: daysAgo(6) },
  { id: 8, employeeId: 20, type: 'sick', startDate: dateOnly(daysAgo(0)), endDate: dateOnly(daysAgo(0)), days: 1, reason: 'ปวดท้อง', status: 'approved', reviewedBy: 4, reviewedAt: daysAgo(0, 9), createdAt: daysAgo(0, 8) },
  { id: 9, employeeId: 10, type: 'annual', startDate: dateOnly(daysAgo(-21)), endDate: dateOnly(daysAgo(-22)), days: 2, reason: 'งานแต่งงานญาติ', status: 'pending', reviewedBy: null, reviewedAt: null, createdAt: daysAgo(2) },
];

export const leaveQuota = { annual: 10, sick: 30, personal: 3 };

// ---------------- Logs ----------------
// Activity log = การกระทำของผู้ใช้ (login, ดูข้อมูล, ส่งคำขอ ฯลฯ)
// Audit log    = การเปลี่ยนแปลงข้อมูล พร้อมค่าก่อน/หลัง (CREATE / UPDATE / DELETE)
const sampleActivity = [
  [1, 'LOGIN', 'auth', 'เข้าสู่ระบบ', 1],
  [2, 'LOGIN', 'auth', 'เข้าสู่ระบบ', 0],
  [2, 'APPROVE_LEAVE', 'leave', 'อนุมัติคำขอลา #8', 0],
  [3, 'LOGIN', 'auth', 'เข้าสู่ระบบ', 2],
  [3, 'CREATE_LEAVE', 'leave', 'ส่งคำขอลาพักร้อน 3 วัน', 1],
  [1, 'UPDATE_EMPLOYEE', 'employee', 'แก้ไขข้อมูลพนักงาน EMP008', 3],
  [2, 'CREATE_EMPLOYEE', 'employee', 'เพิ่มพนักงานใหม่ EMP022', 15],
  [1, 'UPDATE_DEPARTMENT', 'department', 'แก้ไขแผนก IT', 20],
  [2, 'REJECT_LEAVE', 'leave', 'ไม่อนุมัติคำขอลา #7', 4],
  [5, 'LOGIN', 'auth', 'เข้าสู่ระบบ', 5],
  [5, 'LOGOUT', 'auth', 'ออกจากระบบ', 5],
  [1, 'UPDATE_USER_ROLE', 'user', 'เปลี่ยนสิทธิ์ผู้ใช้ nattapon@company.com เป็น hr', 30],
  [7, 'LOGIN_FAILED', 'auth', 'เข้าสู่ระบบไม่สำเร็จ (รหัสผ่านไม่ถูกต้อง)', 60],
];

export const activityLogs = sampleActivity
  .map(([userId, action, module, description, ago], i) => ({
    id: i + 1,
    userId,
    action,
    module,
    description,
    ipAddress: `192.168.1.${10 + userId}`,
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130',
    createdAt: daysAgo(ago, 8 + (i % 9)),
  }))
  .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  .map((l, i, arr) => ({ ...l, id: arr.length - i }));

export const auditLogs = [
  { userId: 1, action: 'UPDATE', entityType: 'employee', entityId: 8, oldValues: { status: 'active' }, newValues: { status: 'on_leave' }, ago: 3 },
  { userId: 2, action: 'CREATE', entityType: 'employee', entityId: 22, oldValues: null, newValues: { employeeCode: 'EMP022', firstName: 'รัชนี', lastName: 'อ่อนหวาน', position: 'Backend Developer', departmentId: 3 }, ago: 15 },
  { userId: 1, action: 'UPDATE', entityType: 'department', entityId: 3, oldValues: { budget: 3800000 }, newValues: { budget: 4200000 }, ago: 20 },
  { userId: 2, action: 'UPDATE', entityType: 'leave_request', entityId: 7, oldValues: { status: 'pending' }, newValues: { status: 'rejected' }, ago: 4 },
  { userId: 2, action: 'UPDATE', entityType: 'leave_request', entityId: 8, oldValues: { status: 'pending' }, newValues: { status: 'approved' }, ago: 0 },
  { userId: 1, action: 'UPDATE', entityType: 'user', entityId: 4, oldValues: { role: 'employee' }, newValues: { role: 'hr' }, ago: 30 },
  { userId: 1, action: 'UPDATE', entityType: 'employee', entityId: 21, oldValues: { status: 'active' }, newValues: { status: 'resigned' }, ago: 45 },
]
  .map((l, i) => ({
    id: i + 1,
    userId: l.userId,
    action: l.action,
    entityType: l.entityType,
    entityId: l.entityId,
    oldValues: l.oldValues,
    newValues: l.newValues,
    ipAddress: `192.168.1.${10 + l.userId}`,
    createdAt: daysAgo(l.ago, 10 + i),
  }))
  .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  .map((l, i, arr) => ({ ...l, id: arr.length - i }));

// ตัวนับ id ถัดไปของแต่ละตาราง (จำลอง SERIAL)
const nextIdOf = (arr) => arr.reduce((m, x) => Math.max(m, x.id), 0) + 1;
export const sequences = {
  departments: nextIdOf(departments),
  employees: nextIdOf(employees),
  users: nextIdOf(users),
  leaveRequests: nextIdOf(leaveRequests),
  activityLogs: nextIdOf(activityLogs),
  auditLogs: nextIdOf(auditLogs),
};
export const nextId = (table) => sequences[table]++;

export { DEMO_PASSWORD };
