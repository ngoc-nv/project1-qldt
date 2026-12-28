const AttendanceService = require("../services/attendance-service");

class AttendanceController {
  constructor(attendanceService = new AttendanceService()) {
    this.attendanceService = attendanceService;

    this.createSession = this.createSession.bind(this);
    this.getSessionsByClass = this.getSessionsByClass.bind(this);
    this.deleteSessions = this.deleteSessions.bind(this);
    this.recordAttendance = this.recordAttendance.bind(this);
    this.getDetailsBySession = this.getDetailsBySession.bind(this);
    this.getStudentHistory = this.getStudentHistory.bind(this);
  }

  async createSession(req, res, next) {
    try {
      const { startScheduleId, weekNumber } = req.body;
      const created = await this.attendanceService.createSession({
        classId: req.params.classId,
        startScheduleId,
        weekNumber,
        actorId: req.user.id,
        role: req.user.role,
      });

      return res.status(201).json({
        message: "Tạo phiên điểm danh thành công",
        data: created,
      });
    } catch (error) {
      next(error);
    }
  }

  async getSessionsByClass(req, res, next) {
    try {
      const sessions = await this.attendanceService.getSessionsByClass({
        classId: req.params.classId,
        actorId: req.user.id,
        role: req.user.role,
      });

      return res.status(200).json({ data: sessions });
    } catch (error) {
      next(error);
    }
  }

  async deleteSessions(req, res, next) {
    try {
      const { ids } = req.body;
      await this.attendanceService.deleteSessions(ids, {
        actorId: req.user.id,
        role: req.user.role,
      });

      return res.status(200).json({
        message: "Xóa phiên điểm danh thành công",
      });
    } catch (error) {
      next(error);
    }
  }

  async recordAttendance(req, res, next) {
    try {
      const details = await this.attendanceService.recordAttendance({
        classId: req.params.classId,
        sessionId: req.params.sessionId,
        records: req.body.records,
        actorId: req.user.id,
        role: req.user.role,
      });

      return res.status(200).json({
        message: "Cập nhật điểm danh thành công",
        data: details,
      });
    } catch (error) {
      next(error);
    }
  }

  async getDetailsBySession(req, res, next) {
    try {
      const details = await this.attendanceService.getDetailsBySession({
        classId: req.params.classId,
        sessionId: req.params.sessionId,
        actorId: req.user.id,
        role: req.user.role,
      });

      return res.status(200).json({ data: details });
    } catch (error) {
      next(error);
    }
  }

  async getStudentHistory(req, res, next) {
    try {
      const details = await this.attendanceService.getStudentHistoryInClass({
        classId: req.params.classId,
        studentId: req.user.id,
        role: req.user.role,
      });

      return res.status(200).json({ data: details });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new AttendanceController();
