CREATE TABLE major_courses (
    id SERIAL PRIMARY KEY, 
    major_id TEXT NOT NULL,
    course_id TEXT NOT NULL,
    
    CONSTRAINT uq_major_courses UNIQUE (major_id, course_id),
    CONSTRAINT fk_mc_major FOREIGN KEY (major_id) 
        REFERENCES majors(id) ON DELETE RESTRICT,
    CONSTRAINT fk_mc_course FOREIGN KEY (course_id) 
        REFERENCES courses(id) ON DELETE RESTRICT
);

CREATE TABLE class_schedules (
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

CREATE TYPE tp_ct_role AS ENUM ('LECTURER', 'ASSISTANT');
CREATE TABLE class_lecturers (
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

CREATE TABLE class_students (
    id SERIAL PRIMARY KEY, 
    class_id INT NOT NULL,
    student_id TEXT NOT NULL,

    CONSTRAINT uq_class_students UNIQUE (class_id, student_id),
    CONSTRAINT fk_cstu_class FOREIGN KEY (class_id) 
        REFERENCES classes(id) ON DELETE RESTRICT,
    CONSTRAINT fk_cstu_student FOREIGN KEY (student_id) 
        REFERENCES students(id) ON DELETE RESTRICT
);