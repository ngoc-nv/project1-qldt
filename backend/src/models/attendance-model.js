class AttendanceSession {
  constructor({ id, class_schedule, week_number = 0 }) {
    this.id = id;
    this.classSchedule = class_schedule;
    this.weekNumber = week_number;
  }
}

class AttendanceDetail {
  constructor({ attendance_session, student, status }) {
    this.attendanceSession = attendance_session;
    this.student = student;
    this.status = status;
  }
}

module.exports = {
  AttendanceSession,
  AttendanceDetail,
};
