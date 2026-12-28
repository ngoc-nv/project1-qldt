class Assignment {
  constructor({
    id,
    title = "",
    file_path = "",
    start_time = "00:00",
    due_time = "00:00",
    class: classObj,
  }) {
    this.id = id;
    this.class = classObj;
    this.title = title;
    this.filePath = file_path;
    this.startTime = start_time;
    this.dueTime = due_time;
  }
}

class AssignmentSubmission {
  constructor({ assignment, student, status, file_path, grade = 0 }) {
    this.assignment = assignment;
    this.student = student;
    this.status = status;
    this.filePath = file_path;
    this.grade = grade;
  }
}

module.exports = {
  Assignment,
  AssignmentSubmission,
};
