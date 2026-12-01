// =============================================================
//  จุดเดียวที่เลือกแหล่งข้อมูล — routes/services ใช้ `repo` เท่านั้น
//  DATA_SOURCE=mock      → mockRepo.js (array ใน memory, รีสตาร์ทแล้วรีเซ็ต)
//  DATA_SOURCE=postgres  → pgRepo.js   (ต้องตั้ง DATABASE_URL และรัน npm run migrate — ไฟล์ SQL อยู่ที่ db/)
// =============================================================
import { config } from '../config.js';

if (!['mock', 'postgres'].includes(config.dataSource)) {
  throw new Error(`DATA_SOURCE ต้องเป็น "mock" หรือ "postgres" (ได้ "${config.dataSource}")`);
}
if (config.dataSource === 'postgres' && !config.databaseUrl) {
  throw new Error('DATA_SOURCE=postgres แต่ยังไม่ได้ตั้ง DATABASE_URL ใน .env');
}

export const dataSource = config.dataSource;
export const repo = (dataSource === 'postgres' ? await import('./pgRepo.js') : await import('./mockRepo.js')).default;
