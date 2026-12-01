-- =============================================================
--  OrgManage — seed.sql  (migration 002_seed)  — generated from Backend/src/data/mockData.js
--  ข้อมูลตั้งต้นสำหรับ migrate: ปลอดภัย ไม่ลบข้อมูลเดิม
--    • ใส่ข้อมูลเฉพาะเมื่อ DB ยังว่าง (ไม่มีแผนก/พนักงาน) และยังไม่เคยรัน 002_seed
--    • ถ้าไม่เข้าเงื่อนไขจะข้ามทั้งหมด (NOTICE) — รันซ้ำได้
--  รหัสผ่านทุกบัญชี: password123
--  วันที่ทั้งหมดอิงจาก CURRENT_DATE ณ ตอนรัน
--
--  ลำดับการรัน:  npm run migrate  (รันทั้งสองไฟล์ให้ — ใช้เป็น Release command ได้)
--          หรือ: psql -d orgmanage -f db/migration.sql   (001_initial_schema)
--                psql -d orgmanage -f db/seed.sql        (002_seed)
--  ต้องการล้างแล้วใส่ข้อมูลใหม่ทั้งหมด → ใช้ data.sql แทน
-- =============================================================

BEGIN;

DO $seed$
BEGIN
  IF EXISTS (SELECT 1 FROM schema_migrations WHERE version = '002_seed') THEN
    RAISE NOTICE 'seed: ข้าม — เคยรัน 002_seed แล้ว';
    RETURN;
  END IF;
  IF EXISTS (SELECT 1 FROM departments) OR EXISTS (SELECT 1 FROM employees) THEN
    RAISE NOTICE 'seed: ข้าม — มีข้อมูลอยู่แล้ว (ไม่ใส่ทับ)';
    RETURN;
  END IF;

-- ---------- leave_quotas ----------
INSERT INTO leave_quotas (type, days_per_year) VALUES
  ('annual', 10),
  ('sick', 30),
  ('personal', 3)
ON CONFLICT (type) DO NOTHING;

-- ---------- departments (manager_id ตั้งหลัง insert employees) ----------
INSERT INTO departments (id, code, name, description, budget, created_at) VALUES
  (1, 'EXEC', 'ผู้บริหาร', 'คณะผู้บริหารและวางแผนกลยุทธ์องค์กร', 5000000, (CURRENT_DATE - 900 + TIME '09:00')),
  (2, 'HR', 'ทรัพยากรบุคคล', 'สรรหา พัฒนา และดูแลพนักงาน', 1800000, (CURRENT_DATE - 900 + TIME '09:00')),
  (3, 'IT', 'เทคโนโลยีสารสนเทศ', 'พัฒนาระบบและดูแลโครงสร้างพื้นฐานไอที', 4200000, (CURRENT_DATE - 880 + TIME '09:40')),
  (4, 'FIN', 'การเงินและบัญชี', 'บริหารการเงิน งบประมาณ และบัญชี', 2100000, (CURRENT_DATE - 870 + TIME '09:30')),
  (5, 'MKT', 'การตลาด', 'วางแผนการตลาดและสื่อสารแบรนด์', 2600000, (CURRENT_DATE - 800 + TIME '09:20')),
  (6, 'SALES', 'ฝ่ายขาย', 'ขายและดูแลลูกค้าองค์กร', 3000000, (CURRENT_DATE - 780 + TIME '09:00')),
  (7, 'OPS', 'ปฏิบัติการ', 'บริหารงานปฏิบัติการและโลจิสติกส์', 2300000, (CURRENT_DATE - 700 + TIME '09:40'));

-- ---------- employees ----------
INSERT INTO employees (id, employee_code, first_name, last_name, email, phone, position, department_id, salary, hire_date, status, gender, created_at, updated_at) VALUES
  (1, 'EMP001', 'สมชาย', 'วงศ์ใหญ่', 'admin@company.com', '081-111-1001', 'Chief Executive Officer', 1, 250000, CURRENT_DATE - 1500, 'active', 'male', (CURRENT_DATE - 1500 + TIME '09:00'), (CURRENT_DATE - 1490 + TIME '09:50')),
  (2, 'EMP002', 'วิภาวดี', 'ศรีสุข', 'vipawadee@company.com', '081-111-1002', 'Executive Assistant', 1, 45000, CURRENT_DATE - 1200, 'active', 'female', (CURRENT_DATE - 1200 + TIME '09:00'), (CURRENT_DATE - 1190 + TIME '09:50')),
  (3, 'EMP003', 'กมลวรรณ', 'ใจดี', 'hr@company.com', '081-111-1003', 'HR Manager', 2, 85000, CURRENT_DATE - 1100, 'active', 'female', (CURRENT_DATE - 1100 + TIME '09:20'), (CURRENT_DATE - 1090 + TIME '09:10')),
  (4, 'EMP004', 'ณัฐพล', 'มีสุข', 'nattapon@company.com', '081-111-1004', 'HR Officer', 2, 38000, CURRENT_DATE - 420, 'active', 'male', (CURRENT_DATE - 420 + TIME '09:00'), (CURRENT_DATE - 410 + TIME '09:50')),
  (5, 'EMP005', 'ธนากร', 'เก่งกาจ', 'thanakorn@company.com', '081-111-1005', 'IT Manager', 3, 120000, CURRENT_DATE - 1000, 'active', 'male', (CURRENT_DATE - 1000 + TIME '09:40'), (CURRENT_DATE - 990 + TIME '09:30')),
  (6, 'EMP006', 'พิมพ์ชนก', 'แสงทอง', 'employee@company.com', '081-111-1006', 'Senior Developer', 3, 75000, CURRENT_DATE - 650, 'active', 'female', (CURRENT_DATE - 650 + TIME '09:50'), (CURRENT_DATE - 640 + TIME '09:40')),
  (7, 'EMP007', 'อภิสิทธิ์', 'รุ่งเรือง', 'apisit@company.com', '081-111-1007', 'Frontend Developer', 3, 52000, CURRENT_DATE - 300, 'active', 'male', (CURRENT_DATE - 300 + TIME '09:00'), (CURRENT_DATE - 290 + TIME '09:50')),
  (8, 'EMP008', 'ศิริพร', 'บุญมา', 'siriporn@company.com', '081-111-1008', 'QA Engineer', 3, 45000, CURRENT_DATE - 150, 'on_leave', 'female', (CURRENT_DATE - 150 + TIME '09:30'), (CURRENT_DATE - 140 + TIME '09:20')),
  (9, 'EMP009', 'ประเสริฐ', 'ทองดี', 'prasert@company.com', '081-111-1009', 'Finance Manager', 4, 95000, CURRENT_DATE - 950, 'active', 'male', (CURRENT_DATE - 950 + TIME '09:50'), (CURRENT_DATE - 940 + TIME '09:40')),
  (10, 'EMP010', 'จันทร์เพ็ญ', 'สว่างใจ', 'janpen@company.com', '081-111-1010', 'Accountant', 4, 42000, CURRENT_DATE - 500, 'active', 'female', (CURRENT_DATE - 500 + TIME '09:20'), (CURRENT_DATE - 490 + TIME '09:10')),
  (11, 'EMP011', 'วีระ', 'กล้าหาญ', 'weera@company.com', '081-111-1011', 'Financial Analyst', 4, 48000, CURRENT_DATE - 90, 'active', 'male', (CURRENT_DATE - 90 + TIME '09:30'), (CURRENT_DATE - 80 + TIME '09:20')),
  (12, 'EMP012', 'นภัสสร', 'ฟ้าใส', 'napatsorn@company.com', '081-111-1012', 'Marketing Manager', 5, 90000, CURRENT_DATE - 800, 'active', 'female', (CURRENT_DATE - 800 + TIME '09:20'), (CURRENT_DATE - 790 + TIME '09:10')),
  (13, 'EMP013', 'ชยพล', 'พงษ์ไทย', 'chayapol@company.com', '081-111-1013', 'Content Creator', 5, 35000, CURRENT_DATE - 200, 'active', 'male', (CURRENT_DATE - 200 + TIME '09:20'), (CURRENT_DATE - 190 + TIME '09:10')),
  (14, 'EMP014', 'อรอุมา', 'รักษ์ดี', 'onuma@company.com', '081-111-1014', 'Graphic Designer', 5, 40000, CURRENT_DATE - 60, 'active', 'female', (CURRENT_DATE - 60 + TIME '09:00'), (CURRENT_DATE - 50 + TIME '09:50')),
  (15, 'EMP015', 'สุรชัย', 'ชนะชัย', 'surachai@company.com', '081-111-1015', 'Sales Director', 6, 110000, CURRENT_DATE - 750, 'active', 'male', (CURRENT_DATE - 750 + TIME '09:30'), (CURRENT_DATE - 740 + TIME '09:20')),
  (16, 'EMP016', 'มาลัย', 'หอมจันทร์', 'malai@company.com', '081-111-1016', 'Account Executive', 6, 40000, CURRENT_DATE - 340, 'active', 'female', (CURRENT_DATE - 340 + TIME '09:40'), (CURRENT_DATE - 330 + TIME '09:30')),
  (17, 'EMP017', 'ภานุวัฒน์', 'ศักดิ์ศรี', 'panuwat@company.com', '081-111-1017', 'Sales Executive', 6, 36000, CURRENT_DATE - 120, 'active', 'male', (CURRENT_DATE - 120 + TIME '09:00'), (CURRENT_DATE - 110 + TIME '09:50')),
  (18, 'EMP018', 'ปิยะนุช', 'แก้วใส', 'piyanuch@company.com', '081-111-1018', 'Sales Executive', 6, 36000, CURRENT_DATE - 30, 'active', 'female', (CURRENT_DATE - 30 + TIME '09:30'), (CURRENT_DATE - 20 + TIME '09:20')),
  (19, 'EMP019', 'เกียรติศักดิ์', 'มั่นคง', 'kiattisak@company.com', '081-111-1019', 'Operations Manager', 7, 88000, CURRENT_DATE - 690, 'active', 'male', (CURRENT_DATE - 690 + TIME '09:30'), (CURRENT_DATE - 680 + TIME '09:20')),
  (20, 'EMP020', 'สุดารัตน์', 'เพชรงาม', 'sudarat@company.com', '081-111-1020', 'Logistics Coordinator', 7, 34000, CURRENT_DATE - 250, 'active', 'female', (CURRENT_DATE - 250 + TIME '09:10'), (CURRENT_DATE - 240 + TIME '09:00')),
  (21, 'EMP021', 'ธีรวัฒน์', 'ปัญญาดี', 'teerawat@company.com', '081-111-1021', 'Warehouse Supervisor', 7, 38000, CURRENT_DATE - 400, 'resigned', 'male', (CURRENT_DATE - 400 + TIME '09:40'), (CURRENT_DATE - 390 + TIME '09:30')),
  (22, 'EMP022', 'รัชนี', 'อ่อนหวาน', 'ratchanee@company.com', '081-111-1022', 'Backend Developer', 3, 58000, CURRENT_DATE - 15, 'active', 'female', (CURRENT_DATE - 15 + TIME '09:15'), (CURRENT_DATE - 5 + TIME '09:05'));

UPDATE departments SET manager_id = v.manager_id
FROM (VALUES
  (1, 1),
  (2, 3),
  (3, 5),
  (4, 9),
  (5, 12),
  (6, 15),
  (7, 19)
) AS v(id, manager_id)
WHERE departments.id = v.id;

-- ---------- users (password: password123, bcrypt cost 10) ----------
INSERT INTO users (id, employee_id, email, password_hash, role, is_active, last_login_at) VALUES
  (1, 1, 'admin@company.com', '$2b$10$TNTfgTKwUGnD8sWxxyhfQe4fIyKFxnBtBcRNBmgsybW1ZqRmMjkyO', 'admin', TRUE, (CURRENT_DATE - 1 + TIME '09:37')),
  (2, 3, 'hr@company.com', '$2b$10$TNTfgTKwUGnD8sWxxyhfQe4fIyKFxnBtBcRNBmgsybW1ZqRmMjkyO', 'hr', TRUE, (CURRENT_DATE + TIME '08:00')),
  (3, 6, 'employee@company.com', '$2b$10$TNTfgTKwUGnD8sWxxyhfQe4fIyKFxnBtBcRNBmgsybW1ZqRmMjkyO', 'employee', TRUE, (CURRENT_DATE - 2 + TIME '09:14')),
  (4, 4, 'nattapon@company.com', '$2b$10$TNTfgTKwUGnD8sWxxyhfQe4fIyKFxnBtBcRNBmgsybW1ZqRmMjkyO', 'hr', TRUE, (CURRENT_DATE - 3 + TIME '09:51')),
  (5, 7, 'apisit@company.com', '$2b$10$TNTfgTKwUGnD8sWxxyhfQe4fIyKFxnBtBcRNBmgsybW1ZqRmMjkyO', 'employee', TRUE, (CURRENT_DATE - 5 + TIME '09:05')),
  (6, 10, 'janpen@company.com', '$2b$10$TNTfgTKwUGnD8sWxxyhfQe4fIyKFxnBtBcRNBmgsybW1ZqRmMjkyO', 'employee', TRUE, NULL),
  (7, 21, 'teerawat@company.com', '$2b$10$TNTfgTKwUGnD8sWxxyhfQe4fIyKFxnBtBcRNBmgsybW1ZqRmMjkyO', 'employee', FALSE, (CURRENT_DATE - 60 + TIME '09:00'));

-- ---------- leave_requests ----------
INSERT INTO leave_requests (id, employee_id, type, start_date, end_date, days, reason, status, reviewed_by, reviewed_at, created_at) VALUES
  (1, 6, 'annual', CURRENT_DATE + 7, CURRENT_DATE + 9, 3, 'พักผ่อนกับครอบครัว', 'pending', NULL, NULL, (CURRENT_DATE - 1 + TIME '09:37')),
  (2, 8, 'sick', CURRENT_DATE - 2, CURRENT_DATE + 2, 5, 'ผ่าตัดเล็ก ต้องพักฟื้น', 'approved', 2, (CURRENT_DATE - 2 + TIME '11:14'), (CURRENT_DATE - 3 + TIME '09:51')),
  (3, 13, 'personal', CURRENT_DATE + 3, CURRENT_DATE + 3, 1, 'ติดต่อราชการ', 'pending', NULL, NULL, (CURRENT_DATE + TIME '10:00')),
  (4, 16, 'annual', CURRENT_DATE - 20, CURRENT_DATE - 18, 3, 'ท่องเที่ยวต่างจังหวัด', 'approved', 2, (CURRENT_DATE - 25 + TIME '09:25'), (CURRENT_DATE - 27 + TIME '09:39')),
  (5, 7, 'sick', CURRENT_DATE - 12, CURRENT_DATE - 12, 1, 'ไข้หวัด', 'approved', 2, (CURRENT_DATE - 12 + TIME '13:24'), (CURRENT_DATE - 12 + TIME '09:24')),
  (6, 6, 'personal', CURRENT_DATE - 40, CURRENT_DATE - 40, 1, 'ย้ายบ้าน', 'approved', 2, (CURRENT_DATE - 44 + TIME '09:08'), (CURRENT_DATE - 45 + TIME '09:45')),
  (7, 17, 'annual', CURRENT_DATE + 14, CURRENT_DATE + 18, 5, 'กลับบ้านต่างจังหวัด', 'rejected', 2, (CURRENT_DATE - 4 + TIME '09:28'), (CURRENT_DATE - 6 + TIME '09:42')),
  (8, 20, 'sick', CURRENT_DATE, CURRENT_DATE, 1, 'ปวดท้อง', 'approved', 4, (CURRENT_DATE + TIME '09:00'), (CURRENT_DATE + TIME '08:00')),
  (9, 10, 'annual', CURRENT_DATE + 21, CURRENT_DATE + 22, 2, 'งานแต่งงานญาติ', 'pending', NULL, NULL, (CURRENT_DATE - 2 + TIME '09:14'));

-- ---------- activity_logs ----------
INSERT INTO activity_logs (id, user_id, action, module, description, ip_address, user_agent, created_at) VALUES
  (1, 7, 'LOGIN_FAILED', 'auth', 'เข้าสู่ระบบไม่สำเร็จ (รหัสผ่านไม่ถูกต้อง)', '192.168.1.17', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130', (CURRENT_DATE - 60 + TIME '11:00')),
  (2, 1, 'UPDATE_USER_ROLE', 'user', 'เปลี่ยนสิทธิ์ผู้ใช้ nattapon@company.com เป็น hr', '192.168.1.11', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130', (CURRENT_DATE - 30 + TIME '10:30')),
  (3, 1, 'UPDATE_DEPARTMENT', 'department', 'แก้ไขแผนก IT', '192.168.1.11', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130', (CURRENT_DATE - 20 + TIME '15:20')),
  (4, 2, 'CREATE_EMPLOYEE', 'employee', 'เพิ่มพนักงานใหม่ EMP022', '192.168.1.12', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130', (CURRENT_DATE - 15 + TIME '14:15')),
  (5, 5, 'LOGIN', 'auth', 'เข้าสู่ระบบ', '192.168.1.15', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130', (CURRENT_DATE - 5 + TIME '08:05')),
  (6, 5, 'LOGOUT', 'auth', 'ออกจากระบบ', '192.168.1.15', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130', (CURRENT_DATE - 5 + TIME '09:05')),
  (7, 2, 'REJECT_LEAVE', 'leave', 'ไม่อนุมัติคำขอลา #7', '192.168.1.12', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130', (CURRENT_DATE - 4 + TIME '16:28')),
  (8, 1, 'UPDATE_EMPLOYEE', 'employee', 'แก้ไขข้อมูลพนักงาน EMP008', '192.168.1.11', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130', (CURRENT_DATE - 3 + TIME '13:51')),
  (9, 3, 'LOGIN', 'auth', 'เข้าสู่ระบบ', '192.168.1.13', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130', (CURRENT_DATE - 2 + TIME '11:14')),
  (10, 1, 'LOGIN', 'auth', 'เข้าสู่ระบบ', '192.168.1.11', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130', (CURRENT_DATE - 1 + TIME '08:37')),
  (11, 3, 'CREATE_LEAVE', 'leave', 'ส่งคำขอลาพักร้อน 3 วัน', '192.168.1.13', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130', (CURRENT_DATE - 1 + TIME '12:37')),
  (12, 2, 'LOGIN', 'auth', 'เข้าสู่ระบบ', '192.168.1.12', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130', (CURRENT_DATE + TIME '09:00')),
  (13, 2, 'APPROVE_LEAVE', 'leave', 'อนุมัติคำขอลา #8', '192.168.1.12', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130', (CURRENT_DATE + TIME '10:00'));

-- ---------- audit_logs (append-only: INSERT ได้, UPDATE/DELETE ไม่ได้) ----------
INSERT INTO audit_logs (id, user_id, action, entity_type, entity_id, old_values, new_values, ip_address, created_at) VALUES
  (1, 1, 'UPDATE', 'employee', 21, '{"status":"active"}'::jsonb, '{"status":"resigned"}'::jsonb, '192.168.1.11', (CURRENT_DATE - 45 + TIME '16:45')),
  (2, 1, 'UPDATE', 'user', 4, '{"role":"employee"}'::jsonb, '{"role":"hr"}'::jsonb, '192.168.1.11', (CURRENT_DATE - 30 + TIME '15:30')),
  (3, 1, 'UPDATE', 'department', 3, '{"budget":3800000}'::jsonb, '{"budget":4200000}'::jsonb, '192.168.1.11', (CURRENT_DATE - 20 + TIME '12:20')),
  (4, 2, 'CREATE', 'employee', 22, NULL, '{"employeeCode":"EMP022","firstName":"รัชนี","lastName":"อ่อนหวาน","position":"Backend Developer","departmentId":3}'::jsonb, '192.168.1.12', (CURRENT_DATE - 15 + TIME '11:15')),
  (5, 2, 'UPDATE', 'leave_request', 7, '{"status":"pending"}'::jsonb, '{"status":"rejected"}'::jsonb, '192.168.1.12', (CURRENT_DATE - 4 + TIME '13:28')),
  (6, 1, 'UPDATE', 'employee', 8, '{"status":"active"}'::jsonb, '{"status":"on_leave"}'::jsonb, '192.168.1.11', (CURRENT_DATE - 3 + TIME '10:51')),
  (7, 2, 'UPDATE', 'leave_request', 8, '{"status":"pending"}'::jsonb, '{"status":"approved"}'::jsonb, '192.168.1.12', (CURRENT_DATE + TIME '14:00'));

-- ---------- ตั้ง sequence ให้ต่อจาก id ที่ insert ไว้ ----------
PERFORM setval('departments_id_seq',    (SELECT MAX(id) FROM departments));
PERFORM setval('employees_id_seq',      (SELECT MAX(id) FROM employees));
PERFORM setval('users_id_seq',          (SELECT MAX(id) FROM users));
PERFORM setval('leave_requests_id_seq', (SELECT MAX(id) FROM leave_requests));
PERFORM setval('activity_logs_id_seq',  (SELECT MAX(id) FROM activity_logs));
PERFORM setval('audit_logs_id_seq',     (SELECT MAX(id) FROM audit_logs));

INSERT INTO schema_migrations (version, description)
VALUES ('002_seed', 'ข้อมูลตั้งต้นจาก mockData.js');

RAISE NOTICE 'seed: ใส่ข้อมูลตั้งต้นเรียบร้อย';
END
$seed$;

COMMIT;
