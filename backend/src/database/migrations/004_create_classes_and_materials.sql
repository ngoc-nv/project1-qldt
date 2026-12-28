CREATE TABLE classes (
    id SERIAL PRIMARY KEY,
    course_id TEXT NOT NULL,
    classroom_id TEXT NOT NULL,
    max_students INT NOT NULL CHECK (max_students > 0),
    
    CONSTRAINT fk_class_course FOREIGN KEY (course_id) 
        REFERENCES courses(id) ON DELETE RESTRICT,
    CONSTRAINT fk_class_classroom FOREIGN KEY (classroom_id) 
        REFERENCES classrooms(id) ON DELETE RESTRICT
);

CREATE TABLE learning_materials (
    id SERIAL PRIMARY KEY,
    course_id TEXT NOT NULL,
    title TEXT NOT NULL,
    file_path TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT fk_material_course FOREIGN KEY (course_id) 
        REFERENCES courses(id) ON DELETE CASCADE
);