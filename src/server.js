import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config.js';
import { dataSource, repo } from './data/index.js';
import authRoutes from './routes/auth.js';
import employeeRoutes from './routes/employees.js';
import departmentRoutes from './routes/departments.js';
import leaveRoutes from './routes/leaves.js';
import userRoutes from './routes/users.js';
import logRoutes from './routes/logs.js';
import dashboardRoutes from './routes/dashboard.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: config.corsOrigin, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.set('trust proxy', config.trustProxy);

app.get('/api/health', async (_req, res) => {
  try {
    await repo.ping();
    res.json({ status: 'ok', dataSource, time: new Date().toISOString() });
  } catch {
    res.status(503).json({ status: 'db_unavailable', dataSource, time: new Date().toISOString() });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/leaves', leaveRoutes);
app.use('/api/users', userRoutes);
app.use('/api/logs', logRoutes);

app.use((req, res) => res.status(404).json({ message: `ไม่พบ endpoint ${req.method} ${req.path}` }));

// error จาก PostgreSQL ที่ควรตอบเป็น 4xx แทน 500
const PG_ERRORS = {
  23505: [409, 'ข้อมูลซ้ำกับที่มีอยู่แล้ว'],             // unique_violation
  23503: [400, 'ข้อมูลอ้างอิงไม่ถูกต้อง หรือยังถูกใช้งานอยู่'], // foreign_key_violation
  23514: [400, 'ข้อมูลไม่ผ่านเงื่อนไขที่กำหนด'],          // check_violation
  '22P02': [400, 'รูปแบบข้อมูลไม่ถูกต้อง'],               // invalid_text_representation (เช่น enum ผิด)
  '22007': [400, 'รูปแบบวันที่ไม่ถูกต้อง'],               // invalid_datetime_format
  '22008': [400, 'วันที่ไม่ถูกต้อง'],                      // datetime_field_overflow
};

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  const pgError = err.code && PG_ERRORS[err.code];
  const status = pgError ? pgError[0] : err.status || 500;
  const message = pgError ? pgError[1] : status >= 500 ? 'เกิดข้อผิดพลาดภายในระบบ' : err.message;
  if (status >= 500 || pgError) console.error(err);
  res.status(status).json({ message, details: err.details });
});

try {
  await repo.ping();
} catch (err) {
  console.error(`❌ เชื่อมต่อฐานข้อมูลไม่ได้ (DATA_SOURCE=${dataSource}): ${err.message}`);
  console.error('   ตรวจ DATABASE_URL และว่ารัน npm run migrate แล้ว');
  process.exit(1);
}

app.listen(config.port, config.host, () => {
  console.log(`✅ API running on http://${config.host}:${config.port}  (data source: ${dataSource})`);
  console.log('   Demo accounts (password: password123)');
  console.log('   - admin@company.com    (Admin)');
  console.log('   - hr@company.com       (HR)');
  console.log('   - employee@company.com (Employee)');
});
