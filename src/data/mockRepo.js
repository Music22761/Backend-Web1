// Repository แบบ mock — interface เดียวกับ pgRepo.js ทุก method เป็น async
// คืนค่าเป็นสำเนา (ไม่ใช่ object ตัวจริง) เพื่อให้ routes ต้องเรียก update() เหมือนตอนใช้ DB จริง
import * as m from './mockData.js';
import { paginateArray } from '../utils/http.js';

const copy = (x) => (x == null ? null : structuredClone(x));

function table(arr) {
  const find = (id) => arr.find((x) => x.id === Number(id));
  return {
    async list() { return arr.map(copy); },
    async get(id) { return copy(find(id)); },
    async create(row) { arr.push(copy(row)); return copy(row); },
    async update(id, patch) {
      const x = find(id);
      if (!x) return null;
      Object.assign(x, copy(patch));
      return copy(x);
    },
    async remove(id) {
      const i = arr.findIndex((x) => x.id === Number(id));
      if (i === -1) return false;
      arr.splice(i, 1);
      return true;
    },
  };
}

function userSummary(userId) {
  const u = m.users.find((x) => x.id === userId);
  if (!u) return null;
  const emp = m.employees.find((e) => e.id === u.employeeId);
  return { id: u.id, email: u.email, role: u.role, name: emp ? `${emp.firstName} ${emp.lastName}` : u.email };
}

const inRange = (iso, from, to) => (!from || iso.slice(0, 10) >= from) && (!to || iso.slice(0, 10) <= to);

export default {
  async ping() { return true; },
  async nextId(name) { return m.nextId(name); },

  departments: table(m.departments),
  employees: table(m.employees),
  users: {
    ...table(m.users),
    async getByEmail(email) { return copy(m.users.find((u) => u.email.toLowerCase() === String(email).toLowerCase())); },
  },
  leaves: {
    ...table(m.leaveRequests),
    async listByEmployee(employeeId) { return m.leaveRequests.filter((l) => l.employeeId === employeeId).map(copy); },
  },
  quota: {
    async get() { return { ...m.leaveQuota }; },
  },

  activity: {
    async insert(entry) {
      const row = { id: m.nextId('activityLogs'), ...entry, createdAt: new Date().toISOString() };
      m.activityLogs.unshift(row);
      return copy(row);
    },
    // filters: { userId, module, action, from, to, search, page, pageSize }
    async query({ userId, module, action, from, to, search = '', page, pageSize }) {
      const q = String(search).toLowerCase();
      const list = m.activityLogs
        .filter((l) => !userId || l.userId === userId)
        .filter((l) => !module || l.module === module)
        .filter((l) => !action || l.action === action)
        .filter((l) => inRange(l.createdAt, from, to))
        .map((l) => ({ ...copy(l), user: userSummary(l.userId) }))
        .filter((l) => !q || [l.description, l.action, l.user?.name, l.user?.email, l.ipAddress].some((v) => v?.toLowerCase().includes(q)));
      return paginateArray(list, page, pageSize);
    },
  },

  audit: {
    async insert(entry) {
      const row = { id: m.nextId('auditLogs'), ...copy(entry), createdAt: new Date().toISOString() };
      m.auditLogs.unshift(row);
      return copy(row);
    },
    // filters: { entityType, action, from, to, search, page, pageSize }
    async query({ entityType, action, from, to, search = '', page, pageSize }) {
      const q = String(search).toLowerCase();
      const list = m.auditLogs
        .filter((l) => !entityType || l.entityType === entityType)
        .filter((l) => !action || l.action === action)
        .filter((l) => inRange(l.createdAt, from, to))
        .map((l) => ({ ...copy(l), user: userSummary(l.userId) }))
        .filter((l) => !q || [l.entityType, String(l.entityId), l.user?.name, l.user?.email, JSON.stringify(l.newValues), JSON.stringify(l.oldValues)]
          .some((v) => v?.toLowerCase().includes(q)));
      return paginateArray(list, page, pageSize);
    },
  },
};
