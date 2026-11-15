import { repo } from '../data/index.js';

export const fullName = (emp) => (emp ? `${emp.firstName} ${emp.lastName}` : null);

// โหลดตารางหลัก (พนักงาน/แผนก/ผู้ใช้) ครั้งเดียวต่อ request แล้วค้นหาแบบ sync
export async function loadLookup() {
  const [employees, departments, users] = await Promise.all([
    repo.employees.list(),
    repo.departments.list(),
    repo.users.list(),
  ]);
  const empById = new Map(employees.map((e) => [e.id, e]));
  const deptById = new Map(departments.map((d) => [d.id, d]));
  const userById = new Map(users.map((u) => [u.id, u]));

  const findEmployee = (id) => empById.get(Number(id)) ?? null;
  const findDepartment = (id) => deptById.get(Number(id)) ?? null;

  // ข้อมูลผู้ใช้แบบย่อ (ใช้แนบกับ log / ผู้อนุมัติ)
  const userSummary = (userId) => {
    const u = userById.get(userId);
    if (!u) return null;
    return { id: u.id, email: u.email, role: u.role, name: fullName(findEmployee(u.employeeId)) || u.email };
  };

  const employeeView = (emp, { includeSalary = true } = {}) => {
    const dept = findDepartment(emp.departmentId);
    const view = { ...emp, fullName: fullName(emp), departmentName: dept?.name || null, departmentCode: dept?.code || null };
    if (!includeSalary) delete view.salary;
    return view;
  };

  return { employees, departments, users, findEmployee, findDepartment, userSummary, employeeView };
}
