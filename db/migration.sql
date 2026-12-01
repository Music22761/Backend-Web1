-- =============================================================
--  OrgManage — migration.sql  (version 001_initial_schema)
--  สร้างโครงสร้างฐานข้อมูลทั้งหมด (PostgreSQL 13+)
--
--  ลำดับการรัน:
--    createdb -U postgres orgmanage
--    npm run migrate   (ใน Backend — รัน migration.sql แล้วตามด้วย seed.sql)
--    หรือ: psql -d orgmanage -f db/migration.sql   -- โครงสร้าง
--          psql -d orgmanage -f db/seed.sql        -- ข้อมูล demo (เฉพาะตอน DB ว่าง)
--
--  รันซ้ำได้ (idempotent): ใช้ IF NOT EXISTS / CREATE OR REPLACE ทั้งหมด
--  ประวัติ migration เก็บในตาราง schema_migrations
--  Rollback: ดูส่วน "DOWN" ท้ายไฟล์
-- =============================================================

BEGIN;

-- ---------- migration tracking ----------
CREATE TABLE IF NOT EXISTS schema_migrations (
  version     VARCHAR(50) PRIMARY KEY,
  description TEXT        NOT NULL,
  applied_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- ENUM types ----------
-- แยกทีละ type: ถ้ามีบาง type อยู่แล้ว ตัวที่เหลือยังถูกสร้างต่อ
DO $$ BEGIN CREATE TYPE user_role        AS ENUM ('admin', 'hr', 'employee'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE employee_status  AS ENUM ('active', 'on_leave', 'resigned'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE gender_type      AS ENUM ('male', 'female', 'other'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE leave_type       AS ENUM ('annual', 'sick', 'personal'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE leave_status     AS ENUM ('pending', 'approved', 'rejected', 'cancelled'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE audit_action     AS ENUM ('CREATE', 'UPDATE', 'DELETE'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ---------- updated_at trigger ----------
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ---------- departments ----------
CREATE TABLE IF NOT EXISTS departments (
  id           SERIAL PRIMARY KEY,
  code         VARCHAR(20)  NOT NULL UNIQUE,
  name         VARCHAR(150) NOT NULL,
  description  TEXT         NOT NULL DEFAULT '',
  manager_id   INTEGER,                                   -- FK เพิ่มด้านล่าง (อ้างอิง employees)
  budget       NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (budget >= 0),
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ---------- employees ----------
CREATE TABLE IF NOT EXISTS employees (
  id             SERIAL PRIMARY KEY,
  employee_code  VARCHAR(20)  NOT NULL UNIQUE,
  first_name     VARCHAR(100) NOT NULL,
  last_name      VARCHAR(100) NOT NULL,
  email          VARCHAR(255) NOT NULL UNIQUE,
  phone          VARCHAR(30)  NOT NULL DEFAULT '',
  position       VARCHAR(150) NOT NULL,
  department_id  INTEGER      NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
  salary         NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (salary >= 0),
  hire_date      DATE         NOT NULL,
  status         employee_status NOT NULL DEFAULT 'active',
  gender         gender_type  NOT NULL DEFAULT 'other',
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_employees_department ON employees(department_id);
CREATE INDEX IF NOT EXISTS idx_employees_status     ON employees(status);

ALTER TABLE departments
  DROP CONSTRAINT IF EXISTS fk_departments_manager,
  ADD  CONSTRAINT fk_departments_manager FOREIGN KEY (manager_id) REFERENCES employees(id) ON DELETE SET NULL;

-- ---------- users (บัญชีเข้าสู่ระบบ) ----------
CREATE TABLE IF NOT EXISTS users (
  id             SERIAL PRIMARY KEY,
  employee_id    INTEGER      NOT NULL UNIQUE REFERENCES employees(id) ON DELETE CASCADE,
  email          VARCHAR(255) NOT NULL UNIQUE,
  password_hash  VARCHAR(255) NOT NULL,
  role           user_role    NOT NULL DEFAULT 'employee',
  is_active      BOOLEAN      NOT NULL DEFAULT TRUE,
  last_login_at  TIMESTAMPTZ,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ---------- leave_requests ----------
CREATE TABLE IF NOT EXISTS leave_requests (
  id           SERIAL PRIMARY KEY,
  employee_id  INTEGER      NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  type         leave_type   NOT NULL,
  start_date   DATE         NOT NULL,
  end_date     DATE         NOT NULL,
  days         SMALLINT     NOT NULL CHECK (days > 0),
  reason       TEXT         NOT NULL,
  status       leave_status NOT NULL DEFAULT 'pending',
  reviewed_by  INTEGER      REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at  TIMESTAMPTZ,
  review_note  TEXT,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  CHECK (end_date >= start_date)
);
CREATE INDEX IF NOT EXISTS idx_leaves_employee ON leave_requests(employee_id);
CREATE INDEX IF NOT EXISTS idx_leaves_status   ON leave_requests(status);
CREATE INDEX IF NOT EXISTS idx_leaves_dates    ON leave_requests(start_date, end_date);

-- ---------- leave_quotas (โควตาวันลาต่อปี) ----------
CREATE TABLE IF NOT EXISTS leave_quotas (
  type        leave_type PRIMARY KEY,
  days_per_year SMALLINT NOT NULL CHECK (days_per_year >= 0)
);

-- ---------- activity_logs (การกระทำของผู้ใช้) ----------
CREATE TABLE IF NOT EXISTS activity_logs (
  id           BIGSERIAL PRIMARY KEY,
  user_id      INTEGER REFERENCES users(id) ON DELETE SET NULL,
  action       VARCHAR(50)  NOT NULL,          -- LOGIN, LOGOUT, CREATE_LEAVE, ...
  module       VARCHAR(50)  NOT NULL,          -- auth, employee, department, leave, user
  description  TEXT         NOT NULL,
  ip_address   INET,
  user_agent   TEXT,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_activity_user    ON activity_logs(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_created ON activity_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_module  ON activity_logs(module);

-- ---------- audit_logs (การเปลี่ยนแปลงข้อมูล ก่อน/หลัง) ----------
CREATE TABLE IF NOT EXISTS audit_logs (
  id           BIGSERIAL PRIMARY KEY,
  user_id      INTEGER REFERENCES users(id) ON DELETE SET NULL,
  action       audit_action NOT NULL,
  entity_type  VARCHAR(50)  NOT NULL,          -- employee, department, leave_request, user
  entity_id    INTEGER      NOT NULL,
  old_values   JSONB,
  new_values   JSONB,
  ip_address   INET,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_entity  ON audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_user    ON audit_logs(user_id);

-- Audit log ห้ามแก้ไข/ลบ (append-only)
CREATE OR REPLACE FUNCTION prevent_audit_change() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is append-only';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_audit_immutable ON audit_logs;
CREATE TRIGGER trg_audit_immutable BEFORE UPDATE OR DELETE ON audit_logs
  FOR EACH ROW EXECUTE FUNCTION prevent_audit_change();

-- updated_at triggers
DROP TRIGGER IF EXISTS trg_departments_updated ON departments;
CREATE TRIGGER trg_departments_updated BEFORE UPDATE ON departments FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS trg_employees_updated ON employees;
CREATE TRIGGER trg_employees_updated   BEFORE UPDATE ON employees   FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS trg_users_updated ON users;
CREATE TRIGGER trg_users_updated       BEFORE UPDATE ON users       FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS trg_leaves_updated ON leave_requests;
CREATE TRIGGER trg_leaves_updated      BEFORE UPDATE ON leave_requests FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------- บันทึกว่า migration นี้รันแล้ว ----------
INSERT INTO schema_migrations (version, description)
VALUES ('001_initial_schema', 'departments, employees, users, leave_requests, leave_quotas, activity_logs, audit_logs')
ON CONFLICT (version) DO NOTHING;

COMMIT;

-- =============================================================
--  DOWN (rollback) — ลบทุกอย่างที่ migration นี้สร้าง ⚠ ข้อมูลหายทั้งหมด
--  ใช้งาน: คัดลอกส่วนนี้ไปรันเอง (เอา comment ออก)
-- =============================================================
-- BEGIN;
-- DROP TABLE IF EXISTS audit_logs, activity_logs, leave_quotas, leave_requests, users, employees, departments CASCADE;
-- DROP FUNCTION IF EXISTS prevent_audit_change() CASCADE;
-- DROP FUNCTION IF EXISTS set_updated_at() CASCADE;
-- DROP TYPE IF EXISTS audit_action, leave_status, leave_type, gender_type, employee_status, user_role;
-- DELETE FROM schema_migrations WHERE version = '001_initial_schema';
-- COMMIT;
