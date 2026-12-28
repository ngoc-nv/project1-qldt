const MajorService = require("../services/major-service");

class MajorController {
  constructor(majorService = new MajorService()) {
    this.majorService = majorService;

    this.create = this.create.bind(this);
    this.getAll = this.getAll.bind(this);
    this.getByOptions = this.getByOptions.bind(this);
    this.update = this.update.bind(this);
    this.remove = this.remove.bind(this);
  }

  async create(req, res, next) {
    try {
      await this.majorService.createMajor(req.body);
      return res.status(201).json({
        success: true,
        message: "Tạo ngành thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }

  async getAll(req, res, next) {
    try {
      const majors = await this.majorService.getAllMajors();
      return res.status(200).json({
        success: true,
        message: "Danh sách tất cả chuyên ngành",
        data: majors,
      });
    } catch (error) {
      next(error);
    }
  }

  async getByOptions(req, res, next) {
    try {
      const { id, name } = req.query;
      const majors = await this.majorService.getMajorByOptions(id, name);
      return res.status(200).json({
        success: true,
        message: "Danh sách các chuyên ngành thỏa mãn",
        data: majors,
      });
    } catch (error) {
      next(error);
    }
  }

  async update(req, res, next) {
    try {
      const { id } = req.params;
      await this.majorService.updateMajor(id, req.body);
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
      await this.majorService.deleteMajor(ids);
      return res.status(200).json({
        message: "Đã xóa thành công",
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new MajorController();
