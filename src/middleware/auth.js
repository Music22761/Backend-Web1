import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { repo } from '../data/index.js';
import { asyncHandler, HttpError } from '../utils/http.js';

export const authenticate = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new HttpError(401, 'กรุณาเข้าสู่ระบบ');
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    throw new HttpError(401, 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่');
  }
  const user = await repo.users.get(payload.sub);
  if (!user || !user.isActive) throw new HttpError(401, 'บัญชีนี้ไม่สามารถใช้งานได้');
  req.user = { id: user.id, role: user.role, employeeId: user.employeeId, email: user.email };
  next();
});

// ใช้: authorize('admin', 'hr')
export const authorize = (...roles) => (req, _res, next) => {
  if (!req.user) return next(new HttpError(401, 'กรุณาเข้าสู่ระบบ'));
  if (!roles.includes(req.user.role)) return next(new HttpError(403, 'คุณไม่มีสิทธิ์เข้าถึงส่วนนี้'));
  next();
};
