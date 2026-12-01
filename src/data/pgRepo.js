// =============================================================
//  Repository แบบ PostgreSQL — interface เดียวกับ mockRepo.js
//  โครงสร้างตาราง: db/migration.sql · ข้อมูลตั้งต้น: db/seed.sql (รันด้วย npm run migrate)
//  คืนค่าเป็น camelCase, DATE เป็น 'YYYY-MM-DD', TIMESTAMPTZ เป็น ISO string,
//  NUMERIC/BIGINT เป็น number — ให้ API ส่งข้อมูลรูปแบบเดียวกับตอนใช้ mock
// =============================================================
import { isIP } from 'node:net';
import pg from 'pg';
import { config } from '../config.js';
import { paginateResult } from '../utils/http.js';

const { Pool, types } = pg;
types.setTypeParser(1082, (v) => v);          // DATE        → 'YYYY-MM-DD'
types.setTypeParser(1700, (v) => Number(v));  // NUMERIC     → number
types.setTypeParser(20, (v) => Number(v));    // BIGINT      → number (id ของ log, count)

export const pool = new Pool({
  connectionString: config.databaseUrl,
  options: `-c timezone=${config.dbTimezone}`, // DB ของระบบ deploy มักเป็น UTC
});

// TIMESTAMPTZ มาเป็น Date → แปลงเป็น ISO string
const normalize = (row) => {
  for (const k of Object.keys(row)) if (row[k] instanceof Date) row[k] = row[k].toISOString();
  return row;
};
const query = async (text, params = []) => (await pool.query(text, params)).rows.map(normalize);

const toId = (id) => {
  const n = Number(id);
  return Number.isInteger(n) && n > 0 ? n : null;
};
// INET รับเฉพาะ IP ที่ถูกต้อง ('unknown' → NULL)
const toInet = (ip) => (ip && isIP(String(ip).replace(/^::ffff:/, '')) ? String(ip) : null);

// ---------- CRUD ทั่วไปของตารางหลัก ----------
// cols: { camelCase: 'snake_case' }
function table(name, cols) {
  const select = Object.entries(cols).map(([c, s]) => (c === s ? s : `${s} AS "${c}"`)).join(', ');
  const writable = (obj) => Object.keys(obj).filter((k) => k in cols && obj[k] !== undefined);

  return {
    select,
    async list(where = '', params = []) {
      return query(`SELECT ${select} FROM ${name} ${where} ORDER BY id`, params);
    },
    async get(id) {
      const n = toId(id);
      if (!n) return null;
      return (await query(`SELECT ${select} FROM ${name} WHERE id = $1`, [n]))[0] ?? null;
    },
    async findOne(where, params) {
      return (await query(`SELECT ${select} FROM ${name} WHERE ${where} LIMIT 1`, params))[0] ?? null;
    },
    async create(row) {
      const keys = writable(row);
      const sql = `INSERT INTO ${name} (${keys.map((k) => cols[k]).join(', ')})
                   VALUES (${keys.map((_, i) => `$${i + 1}`).join(', ')})
                   RETURNING ${select}`;
      return (await query(sql, keys.map((k) => row[k])))[0];
    },
    async update(id, patch) {
      const n = toId(id);
      if (!n) return null;
      const keys = writable(patch).filter((k) => k !== 'id');
      if (!keys.length) return this.get(n);
      const sql = `UPDATE ${name} SET ${keys.map((k, i) => `${cols[k]} = $${i + 2}`).join(', ')}
                   WHERE id = $1 RETURNING ${select}`;
      return (await query(sql, [n, ...keys.map((k) => patch[k])]))[0] ?? null;
    },
    async remove(id) {
      const n = toId(id);
      if (!n) return false;
      return (await query(`DELETE FROM ${name} WHERE id = $1 RETURNING id`, [n])).length > 0;
    },
  };
}

const departments = table('departments', {
  id: 'id', code: 'code', name: 'name', description: 'description', managerId: 'manager_id',
  budget: 'budget', createdAt: 'created_at', updatedAt: 'updated_at',
});

const employees = table('employees', {
  id: 'id', employeeCode: 'employee_code', firstName: 'first_name', lastName: 'last_name', email: 'email',
  phone: 'phone', position: 'position', departmentId: 'department_id', salary: 'salary', hireDate: 'hire_date',
  status: 'status', gender: 'gender', createdAt: 'created_at', updatedAt: 'updated_at',
});

const usersTable = table('users', {
  id: 'id', employeeId: 'employee_id', email: 'email', passwordHash: 'password_hash', role: 'role',
  isActive: 'is_active', lastLoginAt: 'last_login_at', createdAt: 'created_at', updatedAt: 'updated_at',
});

const leavesTable = table('leave_requests', {
  id: 'id', employeeId: 'employee_id', type: 'type', startDate: 'start_date', endDate: 'end_date', days: 'days',
  reason: 'reason', status: 'status', reviewedBy: 'reviewed_by', reviewedAt: 'reviewed_at', reviewNote: 'review_note',
  createdAt: 'created_at', updatedAt: 'updated_at',
});

const SEQUENCES = { departments: 'departments', employees: 'employees', users: 'users', leaveRequests: 'leave_requests' };

// ---------- logs: กรอง + แบ่งหน้าใน SQL (ตารางโตเรื่อย ๆ) ----------
const USER_JSON = `CASE WHEN u.id IS NULL THEN NULL ELSE json_build_object(
    'id', u.id, 'email', u.email, 'role', u.role,
    'name', COALESCE(e.first_name || ' ' || e.last_name, u.email)) END AS "user"`;
const USER_JOIN = 'LEFT JOIN users u ON u.id = l.user_id LEFT JOIN employees e ON e.id = u.employee_id';

function whereBuilder() {
  const clauses = [];
  const params = [];
  return {
    add(sql, value) {
      if (value === undefined || value === null || value === '') return;
      params.push(value);
      clauses.push(sql.replaceAll('?', `$${params.length}`));
    },
    sql: () => (clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''),
    params,
  };
}

async function pagedLogs(from, select, w, page, pageSize) {
  const where = w.sql();
  const [{ total }] = await query(`SELECT count(*) AS total FROM ${from} ${where}`, w.params);
  const offset = (page - 1) * pageSize;
  const data = await query(
    `SELECT ${select} FROM ${from} ${where}
     ORDER BY l.created_at DESC, l.id DESC
     LIMIT $${w.params.length + 1} OFFSET $${w.params.length + 2}`,
    [...w.params, pageSize, offset],
  );
  return paginateResult(data, total, page, pageSize);
}

export default {
  // ตรวจทั้งการเชื่อมต่อ และว่ารัน migration.sql แล้ว
  async ping() {
    const { rows } = await pool.query(`SELECT to_regclass('public.schema_migrations') AS t`);
    if (!rows[0].t) throw new Error('ยังไม่พบตาราง schema_migrations — กรุณารัน npm run migrate ก่อน');
    return true;
  },
  async nextId(name) {
    const [r] = await query(`SELECT nextval(pg_get_serial_sequence($1, 'id')) AS id`, [SEQUENCES[name]]);
    return r.id;
  },

  departments,
  employees,
  users: {
    ...usersTable,
    getByEmail: (email) => usersTable.findOne('lower(email) = lower($1)', [String(email)]),
  },
  leaves: {
    ...leavesTable,
    listByEmployee: (employeeId) => leavesTable.list('WHERE employee_id = $1', [employeeId]),
  },
  quota: {
    async get() {
      const rows = await query('SELECT type, days_per_year AS days FROM leave_quotas');
      return Object.fromEntries(rows.map((r) => [r.type, r.days]));
    },
  },

  activity: {
    async insert({ userId, action, module, description, ipAddress, userAgent }) {
      const [row] = await query(
        `INSERT INTO activity_logs (user_id, action, module, description, ip_address, user_agent)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        [userId ?? null, action, module, description, toInet(ipAddress), userAgent ?? null],
      );
      return row;
    },
    async query({ userId, module, action, from, to, search, page, pageSize }) {
      const w = whereBuilder();
      w.add('l.user_id = ?', userId);
      w.add('l.module = ?', module);
      w.add('l.action = ?', action);
      w.add('l.created_at::date >= ?::date', from);
      w.add('l.created_at::date <= ?::date', to);
      w.add(`(l.description ILIKE ? OR l.action ILIKE ? OR u.email ILIKE ?
              OR (e.first_name || ' ' || e.last_name) ILIKE ? OR host(l.ip_address) ILIKE ?)`,
        search ? `%${search}%` : undefined);
      const select = `l.id, l.user_id AS "userId", l.action, l.module, l.description,
        host(l.ip_address) AS "ipAddress", l.user_agent AS "userAgent", l.created_at AS "createdAt", ${USER_JSON}`;
      return pagedLogs(`activity_logs l ${USER_JOIN}`, select, w, page, pageSize);
    },
  },

  audit: {
    async insert({ userId, action, entityType, entityId, oldValues, newValues, ipAddress }) {
      const [row] = await query(
        `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, old_values, new_values, ip_address)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
        [userId ?? null, action, entityType, entityId,
          oldValues == null ? null : JSON.stringify(oldValues),
          newValues == null ? null : JSON.stringify(newValues),
          toInet(ipAddress)],
      );
      return row;
    },
    async query({ entityType, action, from, to, search, page, pageSize }) {
      const w = whereBuilder();
      w.add('l.entity_type = ?', entityType);
      w.add('l.action = ?::audit_action', action);
      w.add('l.created_at::date >= ?::date', from);
      w.add('l.created_at::date <= ?::date', to);
      w.add(`(l.entity_type ILIKE ? OR l.entity_id::text ILIKE ? OR u.email ILIKE ?
              OR (e.first_name || ' ' || e.last_name) ILIKE ?
              OR l.new_values::text ILIKE ? OR l.old_values::text ILIKE ?)`,
        search ? `%${search}%` : undefined);
      const select = `l.id, l.user_id AS "userId", l.action, l.entity_type AS "entityType", l.entity_id AS "entityId",
        l.old_values AS "oldValues", l.new_values AS "newValues", host(l.ip_address) AS "ipAddress",
        l.created_at AS "createdAt", ${USER_JSON}`;
      return pagedLogs(`audit_logs l ${USER_JOIN}`, select, w, page, pageSize);
    },
  },
};
