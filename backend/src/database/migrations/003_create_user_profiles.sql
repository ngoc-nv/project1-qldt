CREATE TABLE lecturers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    major_id TEXT NOT NULL,
    personal_info JSON DEFAULT '{}'::json,
    
    CONSTRAINT fk_lecturer_account FOREIGN KEY (id) 
        REFERENCES accounts(id) ON DELETE CASCADE,
    CONSTRAINT fk_lecturer_major FOREIGN KEY (major_id) 
        REFERENCES majors(id) ON DELETE RESTRICT
);

CREATE TABLE students (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    major_id TEXT NOT NULL,
    personal_info JSON DEFAULT '{}'::json,
    
    CONSTRAINT fk_student_account FOREIGN KEY (id) 
        REFERENCES accounts(id) ON DELETE CASCADE,
    CONSTRAINT fk_student_major FOREIGN KEY (major_id) 
        REFERENCES majors(id) ON DELETE RESTRICT
);