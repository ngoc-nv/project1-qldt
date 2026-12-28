const defaultScheduleRepository = require("../repositories/schedule-repo");
const defaultClassRepository = require("../repositories/class-repo");
const defaultConfig = require("../config/env-config");
const {
  transactionQuery: defaultTransactionQuery,
} = require("../config/db-config");
const CustomError = require("../errors/base-error");
const ParameterNotEnoughError = require("../errors/parameter-not-enough-error");
const ParameterValueInvalidError = require("../errors/parameter-value-invalid-error");
const ParameterTypeInvalidError = require("../errors/parameter-type-invalid-error");
const NoDataError = require("../errors/no-data-error");
const UnknownError = require("../errors/unknown-error");

/**
 * Dữ liệu đầu vào khi tạo hoặc cập nhật cấu hình khung giờ và ca học.
 * @typedef {Object} ScheduleConfigInput
 * @property {string} startTimeMorning - Giờ bắt đầu ca sáng.
 * @property {string} endTimeMorning - Giờ kết thúc ca sáng.
 * @property {string} startTimeAfternoon - Giờ bắt đầu ca chiều.
 * @property {string} endTimeAfternoon - Giờ kết thúc ca chiều.
 * @property {number} duration - Thời lượng mỗi ca học (phút), phải lớn hơn 0.
 * @property {number} [numScheduleToBreak] - Số ca học trước khi nghỉ giải lao.
 * @property {number} [breakDuration] - Thời gian nghỉ giải lao (phút).
 */

/**
 * Xử lý nghiệp vụ cấu hình lịch và truy vấn danh sách ca học.
 */
class ScheduleService {
  /**
   * @param {Object} [deps.scheduleRepository]
   * @param {Object} [deps.classRepository]
   * @param {Function} [deps.transactionQuery]
   * @param {Object} [deps.config]
   */
  constructor({
    scheduleRepository = defaultScheduleRepository,
    classRepository = defaultClassRepository,
    transactionQuery = defaultTransactionQuery,
    config = defaultConfig,
  } = {}) {
    this.scheduleRepository = scheduleRepository;
    this.classRepository = classRepository;
    this.transactionQuery = transactionQuery;
    this.config = config;
  }

  /**
   * Kiểm tra sự tồn tại, kiểu dữ liệu và miền giá trị hợp lệ của cấu hình lịch.
   * @param {Object} [data]
   * @throws {ParameterNotEnoughError} Khi thiếu trường bắt buộc.
   * @throws {ParameterTypeInvalidError} Khi sai kiểu dữ liệu.
   * @throws {ParameterValueInvalidError} Khi giá trị số âm, bằng 0 (với duration) hoặc NaN.
   * @private
   */
  _validateConfigInput(data = {}) {
    const {
      startTimeMorning,
      endTimeMorning,
      startTimeAfternoon,
      endTimeAfternoon,
      duration,
      numScheduleToBreak = 0,
      breakDuration = 0,
    } = data;

    if (
      !startTimeMorning ||
      !endTimeMorning ||
      !startTimeAfternoon ||
      !endTimeAfternoon ||
      duration === undefined ||
      duration === null
    ) {
      throw new ParameterNotEnoughError("Thiếu thông tin cấu hình lịch");
    }

    if (
      typeof startTimeMorning !== "string" ||
      typeof endTimeMorning !== "string" ||
      typeof startTimeAfternoon !== "string" ||
      typeof endTimeAfternoon !== "string" ||
      typeof duration !== "number" ||
      typeof numScheduleToBreak !== "number" ||
      typeof breakDuration !== "number"
    ) {
      throw new ParameterTypeInvalidError(
        "Kiểu dữ liệu cấu hình lịch không hợp lệ",
      );
    }

    const TIME_FORMAT_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
    const timeFields = [
      startTimeMorning,
      endTimeMorning,
      startTimeAfternoon,
      endTimeAfternoon,
    ];
    if (timeFields.some((t) => !TIME_FORMAT_REGEX.test(t.trim()))) {
      throw new ParameterValueInvalidError(
        "Định dạng thời gian phải theo dạng HH:mm (ví dụ: 07:00)",
      );
    }

    if (
      Number.isNaN(duration) ||
      duration <= 0 ||
      Number.isNaN(numScheduleToBreak) ||
      numScheduleToBreak < 0 ||
      Number.isNaN(breakDuration) ||
      breakDuration < 0
    ) {
      throw new ParameterValueInvalidError(
        "Giá trị thời lượng ca học hoặc thời gian nghỉ giải lao không hợp lệ",
      );
    }
  }

  /**
   * Lưu cấu hình lịch và sinh lại toàn bộ ca học trong một transaction.
   * Chỉ cho phép thực hiện khi hệ thống chưa có lớp học nào được tạo.
   *
   * @param {Object} [data] - Dữ liệu cấu hình lịch.
   * @returns {Promise<void>}
   * @throws {ParameterNotEnoughError|ParameterTypeInvalidError|ParameterValueInvalidError|UnknownError}
   */
  async saveScheduleConfig(data = {}) {
    try {
      this._validateConfigInput(data);

      // Chạy trong transaction để kiểm tra lớp hiện có và tạo cấu hình đồng nhất, tránh race condition.
      await this.transactionQuery(async (client) => {
        const classes = await this.classRepository.searchAll(client);
        // Chặn đổi cấu hình khi đã có lớp để tránh làm lệch khung giờ của các lớp đang tồn tại.
        if (classes.result) {
          throw new ParameterValueInvalidError(
            "Không thể tạo hoặc sửa cấu hình lịch khi đã có lớp học được tạo",
          );
        }

        await this.scheduleRepository.create(data, client);
      });
    } catch (error) {
      if (this.config.app.env === "dev") {
        console.error("[ScheduleService.saveScheduleConfig] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      // 22P02 là mã lỗi invalid_text_representation của PostgreSQL (thường do sai định dạng kiểu dữ liệu ở DB).
      if (error.code === "22P02") {
        throw new ParameterTypeInvalidError(
          "Dữ liệu cấu hình lịch có định dạng không hợp lệ",
        );
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Lấy cấu hình lịch hiện tại.
   *
   * @returns {Promise<Object>} Thông tin cấu hình lịch.
   * @throws {NoDataError|UnknownError} Khi chưa có cấu hình lịch hoặc lỗi hệ thống.
   */
  async getScheduleConfig() {
    try {
      const { result } = await this.scheduleRepository.getConfig();
      if (!result) {
        throw new NoDataError("Chưa có cấu hình lịch");
      }
      return result;
    } catch (error) {
      if (this.config.app.env === "dev") {
        console.error("[ScheduleService.getScheduleConfig] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Lấy toàn bộ danh sách ca học đã sinh.
   *
   * @returns {Promise<Array<Object>|Object>} Danh sách ca học.
   * @throws {NoDataError|UnknownError} Khi chưa có dữ liệu hoặc lỗi hệ thống.
   */
  async getAllSchedules() {
    try {
      const { result } = await this.scheduleRepository.findAll();
      if (!result) {
        throw new NoDataError("Chưa có cấu hình lịch");
      }
      return result;
    } catch (error) {
      if (this.config.app.env === "dev") {
        console.error("[ScheduleService.getAllSchedules] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }
}

module.exports = ScheduleService;
