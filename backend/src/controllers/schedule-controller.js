const ScheduleService = require("../services/schedule-service");

class ScheduleController {
  constructor(scheduleService = new ScheduleService()) {
    this.scheduleService = scheduleService;

    this.saveConfig = this.saveConfig.bind(this);
    this.getConfig = this.getConfig.bind(this);
    this.getAll = this.getAll.bind(this);
  }

  async saveConfig(req, res, next) {
    try {
      await this.scheduleService.saveScheduleConfig(req.body);
      return res.status(200).json({
        success: true,
        message: "Cập nhật cấu hình lịch và sinh ca học thành công",
        data: null,
      });
    } catch (error) {
      next(error);
    }
  }

  async getConfig(req, res, next) {
    try {
      const config = await this.scheduleService.getScheduleConfig();
      return res.status(200).json({
        success: true,
        message: "Cấu hình thời khóa biểu",
        data: config,
      });
    } catch (error) {
      next(error);
    }
  }

  async getAll(req, res, next) {
    try {
      const schedules = await this.scheduleService.getAllSchedules();
      return res.status(200).json({
        success: true,
        message: "Toàn bộ thời khóa biểu",
        data: schedules,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new ScheduleController();
