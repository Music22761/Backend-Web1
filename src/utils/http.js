export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

// ห่อ async route ให้ส่ง error ไปที่ error handler อัตโนมัติ
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

// req.ip เคารพ 'trust proxy' — อ่าน X-Forwarded-For เฉพาะเมื่อมาจาก proxy ที่เชื่อถือ (ปลอม IP ไม่ได้)
export const getIp = (req) => req.ip || req.socket?.remoteAddress || 'unknown';

// อ่าน page/pageSize จาก query string
export function pageParams(query = {}) {
  const page = Math.max(1, Number(query.page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(query.pageSize) || 20));
  return { page, pageSize };
}

// รูปแบบผลลัพธ์แบ่งหน้าที่ API ส่งออก
export const paginateResult = (data, total, page, pageSize) => ({
  data,
  pagination: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) },
});

// แบ่งหน้า array ที่อยู่ใน memory
export function paginateArray(list, page, pageSize) {
  return paginateResult(list.slice((page - 1) * pageSize, page * pageSize), list.length, page, pageSize);
}

export function paginate(list, query) {
  const { page, pageSize } = pageParams(query);
  return paginateArray(list, page, pageSize);
}

// ตรวจ field ที่จำเป็น
export function requireFields(body, fields) {
  const missing = fields.filter((f) => body[f] === undefined || body[f] === null || String(body[f]).trim() === '');
  if (missing.length) throw new HttpError(400, `กรุณากรอกข้อมูลให้ครบ: ${missing.join(', ')}`, { missing });
}

// คืนเฉพาะ field ที่อนุญาต
export const pick = (obj, keys) =>
  Object.fromEntries(keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));

// เปรียบเทียบค่าเก่า/ใหม่ เก็บเฉพาะ field ที่เปลี่ยนจริง (ใช้กับ audit log)
export function diff(before, after) {
  const oldValues = {};
  const newValues = {};
  for (const key of Object.keys(after)) {
    if (JSON.stringify(before[key]) !== JSON.stringify(after[key])) {
      oldValues[key] = before[key];
      newValues[key] = after[key];
    }
  }
  return { oldValues, newValues, changed: Object.keys(newValues).length > 0 };
}
