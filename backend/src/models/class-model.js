const { Lecturer } = require("./user-model");

class Class {
  constructor({
    id,
    course = null,
    classroom = null,
    max_students = 0,
    lecturer = null,
    assistant = null,
    students = [],
    schedules = [],
  }) {
    this.id = id;
    this.course = course;
    this.classroom = classroom;
    this.maxStudents = max_students;
    this.lecturer = lecturer;
    this.assistant = assistant;
    this.students = students;
    this.schedules = schedules;
  }
}

class ClassLecturer {
  constructor({ id, class_id, lecturer_id, assistant_id, role = "" }) {
    this.id = id;
    this.classId = class_id;
    this.lecturerId = lecturer_id;
    this.assistantId = assistant_id;
    this.role = role;
  }
}

class ClassStudent {
  constructor({ id, class_id, student_id }) {
    this.id = id;
    this.classId = class_id;
    this.studentId = student_id;
  }
}

class LearningMaterial {
  constructor({
    id,
    course_id,
    title = "",
    file_path = "",
    created_at = "00:00 1/1/1000",
  }) {
    this.id = id;
    this.courseId = course_id;
    this.title = title;
    this.filePath = file_path;
    this.createdAt = created_at;
  }
}

module.exports = {
  Class,
  ClassLecturer,
  ClassStudent,
  LearningMaterial,
};
