import 'dotenv/config';

const isProduction = process.env.NODE_ENV === 'production';

// ค่า JWT_SECRET ที่ถือว่า "ยังไม่ได้ตั้ง" (ค่า default / ค่าตัวอย่างใน .env.example)
const WEAK_SECRETS = new Set(['', 'dev-secret-change-me', 'change-me-to-a-long-random-string']);
const jwtSecret = process.env.JWT_SECRET || '';
if (WEAK_SECRETS.has(jwtSecret) || jwtSecret.length < 32) {
  const msg = 'JWT_SECRET ยังเป็นค่าเริ่มต้นหรือสั้นกว่า 32 ตัวอักษร — สร้างใหม่ด้วย: openssl rand -hex 32';
  if (isProduction) throw new Error(msg);
  console.warn(`⚠ ${msg} (ยอมให้รันเพราะไม่ใช่ NODE_ENV=production)`);
}

// Express 'trust proxy': เชื่อ X-Forwarded-For เฉพาะจาก proxy ที่ระบุ
//   false (ไม่มี proxy) | loopback (nginx เครื่องเดียวกัน — ค่าเริ่มต้น) | IP/subnet คั่นด้วย , | จำนวน hop
function parseTrustProxy(v) {
  if (v === undefined || v === '') return 'loopback';
  if (v === 'true') throw new Error('TRUST_PROXY=true ทำให้ปลอม IP ได้ — ระบุ IP ของ proxy แทน (เช่น loopback หรือ 10.0.0.5)');
  if (v === 'false') return false;
  if (/^\d+$/.test(v)) return Number(v);
  return v.split(',').map((s) => s.trim());
}

export const config = {
  isProduction,
  port: Number(process.env.PORT) || 4000,
  host: process.env.HOST || '0.0.0.0',
  jwtSecret: jwtSecret || 'dev-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  corsOrigin: (process.env.CORS_ORIGIN || 'http://localhost:5173').split(',').map((s) => s.trim()),
  trustProxy: parseTrustProxy(process.env.TRUST_PROXY),
  // 'mock' (default, ข้อมูลใน memory) หรือ 'postgres' (ใช้ DATABASE_URL)
  dataSource: (process.env.DATA_SOURCE || 'mock').toLowerCase(),
  databaseUrl: process.env.DATABASE_URL || '',
  // timezone ของ session DB — ตัวกรองวันที่ของ log (created_at::date) อิงค่านี้
  dbTimezone: process.env.DB_TIMEZONE || 'Asia/Bangkok',
};

export const ROLES = { ADMIN: 'admin', HR: 'hr', EMPLOYEE: 'employee' };
