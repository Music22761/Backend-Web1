// =============================================================
//  npm run migrate — สร้าง/อัปเดตโครงสร้าง DB แล้วใส่ข้อมูลตั้งต้น (ถ้า DB ยังว่าง)
//  ใช้เป็น Release command ของระบบ deploy ได้: รันซ้ำได้ทุกครั้ง ไม่ลบข้อมูลเดิม
//
//    db/migration.sql  (001_initial_schema) — idempotent
//    db/seed.sql       (002_seed)           — ใส่เฉพาะตอนยังไม่มีแผนก/พนักงาน
//
//  env: DATABASE_URL (จำเป็น) · SEED=false (ไม่ใส่ข้อมูลตั้งต้น) · DB_TIMEZONE (ค่าเริ่มต้น Asia/Bangkok)
//  ไม่รัน db/data.sql — ไฟล์นั้นล้างข้อมูลทั้งหมด ใช้เองด้วย psql เท่านั้น
// =============================================================
import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import pg from 'pg';

const DB_DIR = new URL('../db/', import.meta.url);
const url = process.env.DATABASE_URL;
const seed = !['false', '0', 'no'].includes(String(process.env.SEED ?? 'true').toLowerCase());
const timezone = process.env.DB_TIMEZONE || 'Asia/Bangkok';

if (!url) {
  console.error('✖ ไม่พบ DATABASE_URL');
  process.exit(1);
}

const client = new pg.Client({ connectionString: url, options: `-c timezone=${timezone}` });
client.on('notice', (n) => console.log(`  ${n.message}`));

async function runFile(name) {
  console.log(`▶ ${name}`);
  await client.query(await readFile(new URL(name, DB_DIR), 'utf8'));
}

try {
  await client.connect();
  // กันรันพร้อมกันสองตัว (เช่น deploy ซ้อน) — ตัวที่สองจะรอจนตัวแรกเสร็จ
  await client.query('SELECT pg_advisory_lock(hashtext($1))', ['orgmanage_migrate']);

  await runFile('migration.sql');
  if (seed) await runFile('seed.sql');
  else console.log('▷ ข้าม seed.sql (SEED=false)');

  const { rows } = await client.query('SELECT version FROM schema_migrations ORDER BY version');
  console.log(`✅ migrate เสร็จ — applied: ${rows.map((r) => r.version).join(', ')}`);
} catch (err) {
  console.error(`✖ migrate ล้มเหลว: ${err.message}`);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
