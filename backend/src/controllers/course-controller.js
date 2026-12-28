const CourseService = require("../services/course-service");

class CourseController {
  constructor(courseService = new CourseService()) {
    this.courseService = courseService;

    this.create = this.create.bind(this);
    this.getAll = this.getAll.bind(this);
    this.getByOptions = this.getByOptions.bind(this);
    this.update = this.update.bind(this);
    this.remove = this.remove.bind(this);

    this.getAllLearningMaterials = this.getAllLearningMaterials.bind(this);
    this.addMaterial = this.addMaterial.bind(this);
    this.updateMaterial = this.updateMaterial.bind(this);
    this.removeMaterials = this.removeMaterials.bind(this);
  }

  async create(req, res, next) {
    try {
      await this.courseService.createCourse(req.body);
      return res.status(201).json({
        success: true,
        message: "Tạo môn học thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }

  async getAll(req, res, next) {
    try {
      const courses = await this.courseService.getAllCourses({
        role: req.user.role,
      });
      return res.status(200).json({
        success: true,
        message: "Danh sách tất cả môn học",
        data: courses,
      });
    } catch (error) {
      next(error);
    }
  }

  async getByOptions(req, res, next) {
    try {
      const courses = await this.courseService.getCourseByOptions({
        id: req.query.id,
        name: req.query.name,
        role: req.user.role,
      });
      return res.status(200).json({
        success: true,
        message: "Danh sách môn học thỏa mãn",
        data: courses,
      });
    } catch (error) {
      next(error);
    }
  }

  async update(req, res, next) {
    try {
      await this.courseService.updateCourse(req.params.id, req.body);
      return res.status(200).json({
        success: true,
        message: "Cập nhật môn học thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }

  async remove(req, res, next) {
    try {
      await this.courseService.deleteCourses(req.body.ids);
      return res.status(200).json({
        success: true,
        message: "Xóa môn học thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }

  async getAllLearningMaterials(req, res, next) {
    try {
      const materials = await this.courseService.getAllLearningMaterials(
        req.params.courseId,
        { actorId: req.user.id, role: req.user.role },
      );
      return res.status(200).json({
        success: true,
        message: "Lấy tài liệu học tập thành công",
        data: materials,
      });
    } catch (error) {
      next(error);
    }
  }

  async addMaterial(req, res, next) {
    try {
      await this.courseService.addLearningMaterial(
        req.params.courseId,
        req.body,
        req.user.id,
      );
      return res.status(201).json({
        success: true,
        message: "Thêm tài liệu học tập thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateMaterial(req, res, next) {
    try {
      await this.courseService.updateLearningMaterial(
        req.params.courseId,
        req.body,
        req.user.id,
      );
      return res.status(200).json({
        success: true,
        message: "Cập nhật tài liệu học tập thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }

  async removeMaterials(req, res, next) {
    try {
      await this.courseService.deleteLearningMaterials(
        req.params.courseId,
        req.body.ids,
        req.user.id,
      );
      return res.status(200).json({
        success: true,
        message: "Xóa tài liệu học tập thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new CourseController();
