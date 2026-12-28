CREATE TABLE assignments (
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

CREATE TYPE tp_as_status AS ENUM ('NOT_SUBMITTED', 'SUBMITTED', 'LATE', 'GRADED');
CREATE TABLE assignment_submissions (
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

CREATE TYPE tp_ar_status AS ENUM ('APPROVED', 'REJECTED', 'PENDING');
CREATE TABLE absence_requests (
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

CREATE TABLE attendance_sessions (
    id SERIAL PRIMARY KEY,
    class_schedule_id INT NOT NULL,
    week_number INT NOT NULL CHECK (week_number > 0),
    
    CONSTRAINT uq_attendance_session UNIQUE (class_schedule_id, week_number),
    CONSTRAINT fk_atts_cs FOREIGN KEY (class_schedule_id) 
        REFERENCES class_schedules(id) ON DELETE CASCADE
);

CREATE TYPE tp_ad_status AS ENUM ('PRESENT', 'ABSENT', 'LATE', 'EXCUSED');
CREATE TABLE attendance_details (
    attendance_session_id INT NOT NULL,
    student_id TEXT NOT NULL,
    status tp_ad_status NOT NULL,
    PRIMARY KEY (attendance_session_id, student_id),
    
    CONSTRAINT fk_attd_session FOREIGN KEY (attendance_session_id) 
        REFERENCES attendance_sessions(id) ON DELETE CASCADE,
    CONSTRAINT fk_attd_student FOREIGN KEY (student_id) 
        REFERENCES students(id) ON DELETE CASCADE
);

CREATE TABLE notifications (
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

CREATE TYPE tp_nr_status AS ENUM ('READ', 'UNREAD');
CREATE TABLE notification_receivers (
    notification_id INT NOT NULL,
    receiver_id TEXT NOT NULL,
    status tp_nr_status NOT NULL DEFAULT 'UNREAD',
    PRIMARY KEY (notification_id, receiver_id),
    
    CONSTRAINT fk_nr_notification FOREIGN KEY (notification_id) 
        REFERENCES notifications(id) ON DELETE CASCADE,
    CONSTRAINT fk_nr_account FOREIGN KEY (receiver_id) 
        REFERENCES accounts(id) ON DELETE CASCADE
);
