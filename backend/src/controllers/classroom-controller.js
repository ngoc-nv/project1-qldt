const ClassroomService = require("../services/classroom-service");

class ClassroomController {
  constructor(classroomService = new ClassroomService()) {
    this.classroomService = classroomService;

    this.create = this.create.bind(this);
    this.getAll = this.getAll.bind(this);
    this.getByOptions = this.getByOptions.bind(this);
    this.update = this.update.bind(this);
    this.remove = this.remove.bind(this);
  }

  async create(req, res, next) {
    try {
      await this.classroomService.createClassroom(req.body);
      return res.status(201).json({
        success: true,
        message: "Tạo phòng thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }

  async getAll(req, res, next) {
    try {
      const classrooms = await this.classroomService.getAllClassrooms();
      return res.status(200).json({
        success: true,
        message: "Danh sách tất cả phòng học",
        data: classrooms,
      });
    } catch (error) {
      next(error);
    }
  }

  async getByOptions(req, res, next) {
    try {
      const { id, minCapacity } = req.query;
      const classrooms = await this.classroomService.getClassroomByOptions(
        id,
        minCapacity,
      );
      return res.status(200).json({
        success: true,
        message: "Danh sách các phòng học thỏa mãn",
        data: classrooms,
      });
    } catch (error) {
      next(error);
    }
  }

  async update(req, res, next) {
    try {
      const { id } = req.params;
      await this.classroomService.updateClassroom(id, req.body);
      return res.status(200).json({
        success: true,
        message: "Cập nhật thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }

  async remove(req, res, next) {
    try {
      const { ids } = req.body;
      await this.classroomService.deleteClassroom(ids);
      return res.status(200).json({
        message: "Đã xóa thành công",
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new ClassroomController();
