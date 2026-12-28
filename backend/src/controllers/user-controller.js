const UserService = require("../services/user-service");

class UserController {
  constructor(userService = new UserService()) {
    this.userService = userService;

    this.getMe = this.getMe.bind(this);
    this.getAllStudents = this.getAllStudents.bind(this);
    this.searchStudents = this.searchStudents.bind(this);
    this.getAllLecturers = this.getAllLecturers.bind(this);
    this.searchLecturers = this.searchLecturers.bind(this);
    this.getClassmates = this.getClassmates.bind(this);
    this.getMyLecturers = this.getMyLecturers.bind(this);
    this.getStudentsByClass = this.getStudentsByClass.bind(this);
    this.getStudentsByTeacher = this.getStudentsByTeacher.bind(this);
    this.update = this.update.bind(this);
  }

  async getMe(req, res, next) {
    try {
      const profile = await this.userService.getMyProfile({
        id: req.user.id,
        role: req.user.role,
      });
      return res.status(200).json({
        success: true,
        message: "Thông tin cá nhân",
        data: profile,
      });
    } catch (error) {
      next(error);
    }
  }

  async getAllStudents(req, res, next) {
    try {
      const students = await this.userService.getAllStudents();
      return res.status(200).json({
        success: true,
        message: "Danh sách tất cả sinh viên",
        data: students,
      });
    } catch (error) {
      next(error);
    }
  }

  async searchStudents(req, res, next) {
    try {
      const students = await this.userService.searchStudents({
        id: req.query.id,
        name: req.query.name,
      });
      return res.status(200).json({
        success: true,
        message: "Danh sách sinh viên thỏa mãn",
        data: students,
      });
    } catch (error) {
      next(error);
    }
  }

  async getAllLecturers(req, res, next) {
    try {
      const lecturers = await this.userService.getAllLecturers();
      return res.status(200).json({
        success: true,
        message: "Danh sách tất cả giảng viên",
        data: lecturers,
      });
    } catch (error) {
      next(error);
    }
  }

  async searchLecturers(req, res, next) {
    try {
      const lecturers = await this.userService.searchLecturers({
        id: req.query.id,
        name: req.query.name,
      });
      return res.status(200).json({
        success: true,
        message: "Danh sách giảng viên thỏa mãn",
        data: lecturers,
      });
    } catch (error) {
      next(error);
    }
  }

  async getClassmates(req, res, next) {
    try {
      const { classId } = req.params;
      const classmates = await this.userService.getClassmatesForStudent({
        classId,
        studentId: req.user.id,
      });
      return res.status(200).json({
        success: true,
        message: "Danh sách bạn học của lớp",
        data: classmates,
      });
    } catch (error) {
      next(error);
    }
  }

  async getMyLecturers(req, res, next) {
    try {
      const { classId } = req.params;
      const lecturers = await this.userService.getLecturersForStudent({
        classId,
        studentId: req.user.id,
      });
      return res.status(200).json({
        success: true,
        message: "Thông tin giáo viên của lớp",
        data: lecturers,
      });
    } catch (error) {
      next(error);
    }
  }

  async getStudentsByClass(req, res, next) {
    try {
      const { classId } = req.params;
      const students = await this.userService.getStudentsInClass({
        classId,
        lecturerId: req.user.id,
      });
      return res.status(200).json({
        success: true,
        message: "Danh sách sinh viên của lớp",
        data: students,
      });
    } catch (error) {
      next(error);
    }
  }

  async getStudentsByTeacher(req, res, next) {
    try {
      const lecturerId = req.user.id;
      const students =
        await this.userService.getStudentsForLecturer(lecturerId);
      return res.status(200).json({
        success: true,
        message: "Danh sách sinh viên do giáo viên quản lí",
        data: students,
      });
    } catch (error) {
      next(error);
    }
  }

  async update(req, res, next) {
    try {
      const actorId = req.user?.id;
      const actorRole = req.user?.role;
      const updated = await this.userService.updateUser(actorId, actorRole, {
        targetId: req.params.id,
        data: req.body,
      });
      return res.status(200).json({
        success: true,
        message: "Cập nhật người dùng thành công",
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new UserController();
