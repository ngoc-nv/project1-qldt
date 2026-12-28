const ClassService = require("../services/class-service");

class ClassController {
  constructor(classService = new ClassService()) {
    this.classService = classService;

    this.create = this.create.bind(this);
    this.getAll = this.getAll.bind(this);
    this.getById = this.getById.bind(this);
    this.update = this.update.bind(this);
    this.remove = this.remove.bind(this);
    this.addStudent = this.addStudent.bind(this);
    this.removeStudent = this.removeStudent.bind(this);
    this.assignAssistant = this.assignAssistant.bind(this);
    this.removeStaff = this.removeStaff.bind(this);
  }

  async create(req, res, next) {
    try {
      const created = await this.classService.createClass(req.body);
      return res.status(201).json({
        success: true,
        message: "Tạo lớp học thành công",
        data: created,
      });
    } catch (error) {
      next(error);
    }
  }

  async getAll(req, res, next) {
    try {
      const classes = await this.classService.getAllClasses({
        role: req.user?.role,
        actorId: req.user?.id,
      });
      return res.status(200).json({
        success: true,
        message: "Danh sách tất cả các lớp",
        data: classes,
      });
    } catch (error) {
      next(error);
    }
  }

  async getById(req, res, next) {
    try {
      const classObj = await this.classService.getClassById(req.params.id, {
        role: req.user?.role,
        actorId: req.user?.id,
      });
      return res.status(200).json({
        success: true,
        message: "Danh sách lớp học thỏa mãn",
        data: classObj,
      });
    } catch (error) {
      next(error);
    }
  }

  async update(req, res, next) {
    try {
      await this.classService.updateClass(req.params.id, req.body);
      return res.status(200).json({
        success: true,
        message: "Cập nhật lớp học thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }

  async remove(req, res, next) {
    try {
      await this.classService.deleteClasses(req.body.ids);
      return res.status(200).json({
        success: true,
        message: "Xóa lớp học thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }

  async addStudent(req, res, next) {
    try {
      const studentId = req.body.studentId;
      await this.classService.addStudentToClass({
        classId: req.params.id,
        studentId,
      });
      return res.status(201).json({
        success: true,
        message: "Thêm sinh viên vào lớp thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }

  async removeStudent(req, res, next) {
    try {
      await this.classService.removeStudentFromClass({
        classId: req.params.id,
        studentId: req.params.studentId,
      });
      return res.status(200).json({
        success: true,
        message: "Xóa sinh viên khỏi lớp thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }

  async assignAssistant(req, res, next) {
    try {
      const assistantId = req.body.assistantId;
      await this.classService.assignAssistant({
        classId: req.params.id,
        assistantId,
      });
      return res.status(200).json({
        success: true,
        message: "Phân công trợ giảng thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }

  async removeStaff(req, res, next) {
    try {
      await this.classService.removeStaff(req.body.ids);
      return res.status(200).json({
        success: true,
        message: "Hủy phân công giảng viên/trợ giảng thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new ClassController();
