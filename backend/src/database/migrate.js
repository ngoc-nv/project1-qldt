const { transactionQuery } = require("../config/db-config");

/**
 * Danh sách câu lệnh DDL khởi tạo ENUM và toàn bộ bảng cho cơ sở dữ liệu hệ thống LMS.
 * Thứ tự tạo bảng được sắp xếp theo phụ thuộc khóa ngoại (`FOREIGN KEY`).
 */
const MIGRATION_STATEMENTS = `
-- 1. ENUM TYPES
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tp_acc_role') THEN
    CREATE TYPE tp_acc_role AS ENUM ('ADMIN', 'LECTURER', 'STUDENT');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tp_acc_status') THEN
    CREATE TYPE tp_acc_status AS ENUM ('ACTIVE', 'LOCKED');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tp_ct_role') THEN
    CREATE TYPE tp_ct_role AS ENUM ('LECTURER', 'ASSISTANT');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tp_as_status') THEN
    CREATE TYPE tp_as_status AS ENUM ('NOT_SUBMITTED', 'SUBMITTED', 'LATE', 'GRADED');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tp_ar_status') THEN
    CREATE TYPE tp_ar_status AS ENUM ('APPROVED', 'REJECTED', 'PENDING');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tp_ad_status') THEN
    CREATE TYPE tp_ad_status AS ENUM ('PRESENT', 'ABSENT', 'LATE', 'EXCUSED');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tp_nr_status') THEN
    CREATE TYPE tp_nr_status AS ENUM ('READ', 'UNREAD');
  END IF;
END
$$;

-- 2. AUTH & SESSIONS
CREATE TABLE IF NOT EXISTS accounts (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL,
    password TEXT NOT NULL,
    role tp_acc_role NOT NULL,
    status tp_acc_status NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    last_login_at TIMESTAMPTZ,
    failed_login_count INT NOT NULL DEFAULT 0,
    locked_until TIMESTAMPTZ,
    last_password_change TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS user_sessions (
    id SERIAL PRIMARY KEY,
    account_id TEXT NOT NULL,
    jti UUID NOT NULL UNIQUE,
    refresh_token TEXT NOT NULL,
    device_info TEXT,
    ip_address TEXT,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT fk_session_account FOREIGN KEY (account_id) 
        REFERENCES accounts(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS password_restore_tokens (
    account_id TEXT PRIMARY KEY,
    token TEXT NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    is_used BOOLEAN NOT NULL DEFAULT FALSE,
    attempt_count  INT NOT NULL DEFAULT 0,
    ip_address TEXT,
    
    CONSTRAINT fk_restore_account FOREIGN KEY (account_id) 
        REFERENCES accounts(id) ON DELETE CASCADE
);

-- 3. CORE CATALOGS
CREATE TABLE IF NOT EXISTS classrooms (
    id TEXT PRIMARY KEY,
    capacity INT NOT NULL CHECK (capacity > 0)
);

CREATE TABLE IF NOT EXISTS schedules (
    id SERIAL PRIMARY KEY,
    weekday INT NOT NULL CHECK (weekday BETWEEN 2 AND 8),
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    CONSTRAINT chk_schedule_time CHECK (end_time > start_time)
);

CREATE TABLE IF NOT EXISTS schedule_config (
    id SERIAL PRIMARY KEY,
    start_time_morning TIME NOT NULL,
    end_time_morning TIME NOT NULL,
    start_time_afternoon TIME NOT NULL,
    end_time_afternoon TIME NOT NULL,
    duration INT NOT NULL CHECK (duration > 0),
    num_schedule_to_break INT NOT NULL CHECK (num_schedule_to_break >= 0),
    break_duration INT NOT NULL CHECK (break_duration >= 0),
    num_schedule_morning INT CHECK (num_schedule_morning >= 0),
    num_schedule_afternoon INT CHECK (num_schedule_afternoon >= 0),
    CONSTRAINT chk_schedule_config_morning CHECK (end_time_morning > start_time_morning),
    CONSTRAINT chk_schedule_config_afternoon CHECK (end_time_afternoon > start_time_afternoon)
);

CREATE TABLE IF NOT EXISTS majors (
    id TEXT PRIMARY KEY,
    name TEXT UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS courses (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    credit INT NOT NULL CHECK (credit > 0)
);

-- 4. USER PROFILES
CREATE TABLE IF NOT EXISTS lecturers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    major_id TEXT NOT NULL,
    personal_info JSON DEFAULT '{}'::json,

    CONSTRAINT fk_lecturer_account FOREIGN KEY (id)
        REFERENCES accounts(id) ON DELETE CASCADE,
    CONSTRAINT fk_lecturer_major FOREIGN KEY (major_id)
        REFERENCES majors(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS students (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    major_id TEXT NOT NULL,
    personal_info JSON DEFAULT '{}'::json,

    CONSTRAINT fk_student_account FOREIGN KEY (id)
        REFERENCES accounts(id) ON DELETE CASCADE,
    CONSTRAINT fk_student_major FOREIGN KEY (major_id)
        REFERENCES majors(id) ON DELETE RESTRICT
);

-- 5. CLASSES & MATERIALS
CREATE TABLE IF NOT EXISTS classes (
    id SERIAL PRIMARY KEY,
    course_id TEXT NOT NULL,
    classroom_id TEXT NOT NULL,
    max_students INT NOT NULL CHECK (max_students > 0),

    CONSTRAINT fk_class_course FOREIGN KEY (course_id)
        REFERENCES courses(id) ON DELETE RESTRICT,
    CONSTRAINT fk_class_classroom FOREIGN KEY (classroom_id)
        REFERENCES classrooms(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS learning_materials (
    id SERIAL PRIMARY KEY,
    course_id TEXT NOT NULL,
    title TEXT NOT NULL,
    file_path TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_material_course FOREIGN KEY (course_id)
        REFERENCES courses(id) ON DELETE CASCADE
);

-- 6. JUNCTION TABLES
CREATE TABLE IF NOT EXISTS major_courses (
    id SERIAL PRIMARY KEY,
    major_id TEXT NOT NULL,
    course_id TEXT NOT NULL,

    CONSTRAINT uq_major_courses UNIQUE (major_id, course_id),
    CONSTRAINT fk_mc_major FOREIGN KEY (major_id)
        REFERENCES majors(id) ON DELETE RESTRICT,
    CONSTRAINT fk_mc_course FOREIGN KEY (course_id)
        REFERENCES courses(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS class_schedules (
    id SERIAL PRIMARY KEY,
    class_id INT NOT NULL,
    schedule_id INT NOT NULL,
    periods_count INT NOT NULL CHECK (periods_count > 0),

    CONSTRAINT uq_class_schedules UNIQUE (class_id, schedule_id),
    CONSTRAINT fk_cs_class FOREIGN KEY (class_id)
        REFERENCES classes(id) ON DELETE CASCADE,
    CONSTRAINT fk_cs_schedule FOREIGN KEY (schedule_id)
        REFERENCES schedules(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS class_lecturers (
    id SERIAL PRIMARY KEY,
    class_id INT NOT NULL,
    lecturer_id TEXT,
    assistant_id TEXT,
    role tp_ct_role,

    CONSTRAINT chk_class_lecturers CHECK (lecturer_id IS NOT NULL OR assistant_id IS NOT NULL),
    CONSTRAINT fk_ct_class FOREIGN KEY (class_id)
        REFERENCES classes(id) ON DELETE CASCADE,
    CONSTRAINT fk_ct_lecturer FOREIGN KEY (lecturer_id)
        REFERENCES lecturers(id) ON DELETE RESTRICT,
    CONSTRAINT fk_ct_student FOREIGN KEY (assistant_id)
        REFERENCES students(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS class_students (
    id SERIAL PRIMARY KEY,
    class_id INT NOT NULL,
    student_id TEXT NOT NULL,

    CONSTRAINT uq_class_students UNIQUE (class_id, student_id),
    CONSTRAINT fk_cstu_class FOREIGN KEY (class_id)
        REFERENCES classes(id) ON DELETE RESTRICT,
    CONSTRAINT fk_cstu_student FOREIGN KEY (student_id)
        REFERENCES students(id) ON DELETE RESTRICT
);

-- 7. ACADEMIC WORKFLOWS & NOTIFICATIONS
CREATE TABLE IF NOT EXISTS assignments (
    id SERIAL PRIMARY KEY,
    class_id INT NOT NULL,
    title TEXT NOT NULL,
    file_path TEXT,
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    due_time TIMESTAMP WITH TIME ZONE NOT NULL,
    
    CONSTRAINT chk_assignment_time CHECK (due_time > start_time),
    CONSTRAINT fk_assignment_class FOREIGN KEY (class_id) 
        REFERENCES classes(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS assignment_submissions (
    assignment_id INT NOT NULL,
    student_id TEXT NOT NULL,
    status tp_as_status NOT NULL DEFAULT 'NOT_SUBMITTED',
    file_path TEXT NOT NULL,
    grade REAL CHECK (grade >= 0 AND grade <= 10),
    PRIMARY KEY (assignment_id, student_id),
    
    CONSTRAINT fk_sub_assignment FOREIGN KEY (assignment_id) 
        REFERENCES assignments(id) ON DELETE CASCADE,
    CONSTRAINT fk_sub_student FOREIGN KEY (student_id) 
        REFERENCES students(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS absence_requests (
    id SERIAL PRIMARY KEY,
    student_id TEXT NOT NULL,
    class_id INT NOT NULL,
    reason TEXT NOT NULL,
    status tp_ar_status NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    responded_at TIMESTAMP WITH TIME ZONE,
    approver_id TEXT,
    
    CONSTRAINT fk_absence_student FOREIGN KEY (student_id) 
        REFERENCES students(id) ON DELETE CASCADE,
    CONSTRAINT fk_absence_class FOREIGN KEY (class_id) 
        REFERENCES classes(id) ON DELETE CASCADE,
    CONSTRAINT fk_absence_approver FOREIGN KEY (approver_id) 
        REFERENCES lecturers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS attendance_sessions (
    id SERIAL PRIMARY KEY,
    class_schedule_id INT NOT NULL,
    week_number INT NOT NULL CHECK (week_number > 0),
    
    CONSTRAINT uq_attendance_session UNIQUE (class_schedule_id, week_number),
    CONSTRAINT fk_atts_cs FOREIGN KEY (class_schedule_id) 
        REFERENCES class_schedules(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS attendance_details (
    attendance_session_id INT NOT NULL,
    student_id TEXT NOT NULL,
    status tp_ad_status NOT NULL,
    PRIMARY KEY (attendance_session_id, student_id),
    
    CONSTRAINT fk_attd_session FOREIGN KEY (attendance_session_id) 
        REFERENCES attendance_sessions(id) ON DELETE CASCADE,
    CONSTRAINT fk_attd_student FOREIGN KEY (student_id) 
        REFERENCES students(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    file_path TEXT,
    content TEXT,
    actor_id TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT chk_notif CHECK(file_path IS NOT NULL OR content IS NOT NULL),
    CONSTRAINT fk_notif_actor FOREIGN KEY (actor_id) 
        REFERENCES accounts(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS notification_receivers (
    notification_id INT NOT NULL,
    receiver_id TEXT NOT NULL,
    status tp_nr_status NOT NULL DEFAULT 'UNREAD',
    PRIMARY KEY (notification_id, receiver_id),
    
    CONSTRAINT fk_nr_notification FOREIGN KEY (notification_id) 
        REFERENCES notifications(id) ON DELETE CASCADE,
    CONSTRAINT fk_nr_account FOREIGN KEY (receiver_id) 
        REFERENCES accounts(id) ON DELETE CASCADE
);
`;

/**
 * Thực thi toàn bộ migration schema trong một transaction duy nhất.
 * Nếu có lỗi, toàn bộ thay đổi sẽ được `ROLLBACK`.
 *
 * @returns {Promise<void>}
 */
async function runMigration() {
  try {
    console.log("[migrate] Starting database migration...");
    await transactionQuery(async (client) => {
      await client.query(MIGRATION_STATEMENTS);
    });
    console.log("[migrate] Database migration completed successfully.");
  } catch (error) {
    console.error("[migrate] Migration failed:", error);
    process.exitCode = 1;
  }
}

runMigration();
