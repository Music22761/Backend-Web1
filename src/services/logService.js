import { repo } from '../data/index.js';
import { getIp } from '../utils/http.js';

// บันทึก Activity log — "ใครทำอะไร" ในระบบ
export function logActivity(req, { userId, action, module, description }) {
  return repo.activity.insert({
    userId: userId !== undefined ? userId : req.user?.id ?? null,
    action,
    module,
    description,
    ipAddress: getIp(req),
    userAgent: req.headers['user-agent'] || '',
  });
}

// บันทึก Audit log — การเปลี่ยนแปลงข้อมูล พร้อมค่าก่อน/หลัง
export function logAudit(req, { action, entityType, entityId, oldValues = null, newValues = null }) {
  return repo.audit.insert({
    userId: req.user?.id ?? null,
    action,
    entityType,
    entityId,
    oldValues,
    newValues,
    ipAddress: getIp(req),
  });
}
