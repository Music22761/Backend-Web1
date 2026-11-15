import 'dotenv/config';

export const config = {
  port: Number(process.env.PORT) || 4000,
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  corsOrigin: (process.env.CORS_ORIGIN || 'http://localhost:5173').split(','),
  // 'mock' (default, ข้อมูลใน memory) หรือ 'postgres' (ใช้ DATABASE_URL)
  dataSource: (process.env.DATA_SOURCE || 'mock').toLowerCase(),
  databaseUrl: process.env.DATABASE_URL || '',
};

export const ROLES = { ADMIN: 'admin', HR: 'hr', EMPLOYEE: 'employee' };
