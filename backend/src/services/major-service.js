const defaultMajorRepository = require("../repositories/major-repo");
const defaultConfig = require("../config/env-config");
const CustomError = require("../errors/base-error");
const ParameterValueInvalidError = require("../errors/parameter-value-invalid-error");
const NoDataError = require("../errors/no-data-error");
const UnknownError = require("../errors/unknown-error");
const ParameterTypeInvalidError = require("../errors/parameter-type-invalid-error");

/**
 * Dữ liệu chuyên ngành đầu vào.
 * @typedef {Object} MajorInput
 * @property {string} [id] - Mã chuyên ngành (bắt buộc khi tạo mới).
 * @property {string} name - Tên chuyên ngành.
 */

/**
 * Xử lý nghiệp vụ cho thực thể chuyên ngành (Major).
 */
class MajorService {
  /**
   * @param {Object} [deps.majorRepository]
   * @param {Object} [deps.config]
   */
  constructor({
    majorRepository = defaultMajorRepository,
    config = defaultConfig,
  } = {}) {
    this.majorRepository = majorRepository;
    this.config = config;
  }

  /**
   * Tạo chuyên ngành mới.
   *
   * @param {MajorInput} data - Thông tin chuyên ngành cần tạo.
   * @returns {Promise<void>}
   * @throws {ParameterValueInvalidError} Khi trùng mã hoặc tên chuyên ngành (lỗi PostgreSQL `23505`).
   * @throws {UnknownError} Khi xảy ra lỗi hệ thống hoặc lỗi không xác định.
   */
  async createMajor(data) {
    try {
      await this.majorRepository.create(data);
    } catch (error) {
      if (this.config.app.env === "dev") {
        console.error("[MajorService.createMajor] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      // 23505 là mã lỗi unique_violation của PostgreSQL (trùng khóa chính hoặc unique constraint).
      if (error.code === "23505") {
        throw new ParameterValueInvalidError("Chuyên ngành đã tồn tại");
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Lấy toàn bộ danh sách chuyên ngành kèm thông tin liên quan.
   *
   * @returns {Promise<Array<import("../models/academic-model").Major>>}
   * @throws {UnknownError} Khi truy vấn thất bại.
   */
  async getAllMajors() {
    try {
      const { result } = await this.majorRepository.searchAll();
      return result || [];
    } catch (error) {
      if (this.config.app.env === "dev") {
        console.error("[MajorService.getAllMajors] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Tìm kiếm chuyên ngành theo mã (`id`), tên (`name`), cả hai hoặc lấy tất cả nếu không truyền điều kiện.
   *
   * @param {string} [id] - Từ khóa hoặc mã chuyên ngành.
   * @param {string} [name] - Từ khóa tên chuyên ngành.
   * @returns {Promise<Array<import("../models/academic-model").Major>>}
   * @throws {NoDataError} Khi không tìm thấy bản ghi phù hợp.
   * @throws {UnknownError} Khi xảy ra lỗi hệ thống.
   */
  async getMajorByOptions(id, name) {
    try {
      let data;

      // Ưu tiên lọc theo cả hai điều kiện nếu cùng có mặt để thu hẹp kết quả chính xác hơn.
      if (id && name) {
        data = await this.majorRepository.searchByIdAndName(id, name);
      } else if (id) {
        data = await this.majorRepository.searchById(id);
      } else if (name) {
        data = await this.majorRepository.searchByName(name);
      } else {
        data = await this.majorRepository.searchAll();
      }

      const result = data?.result;
      if (!result || result.length === 0) {
        throw new NoDataError("Không tìm thấy chuyên ngành");
      }
      return result;
    } catch (error) {
      if (this.config.app.env === "dev") {
        console.error("[MajorService.getMajorByOptions] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Cập nhật thông tin chuyên ngành theo `id`.
   *
   * @param {string} id - ID chuyên ngành cần cập nhật.
   * @param {MajorInput} data - Dữ liệu cập nhật.
   * @returns {Promise<void>}
   * @throws {ParameterValueInvalidError} Khi tên chuyên ngành bị trùng (lỗi PostgreSQL `23505`).
   * @throws {UnknownError} Khi xảy ra lỗi hệ thống.
   */
  async updateMajor(id, data) {
    try {
      await this.majorRepository.update(id, data);
    } catch (error) {
      if (this.config.app.env === "dev") {
        console.error("[MajorService.updateMajor] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      if (error.code === "23505") {
        throw new ParameterValueInvalidError("Tên chuyên ngành đã tồn tại");
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Xóa một hoặc nhiều chuyên ngành theo danh sách `ids`.
   *
   * @param {Array<string>} ids - Danh sách ID chuyên ngành cần xóa.
   * @returns {Promise<void>}
   * @throws {UnknownError} Khi xảy ra lỗi hệ thống hoặc vi phạm ràng buộc khóa ngoại.
   */
  async deleteMajor(ids) {
    try {
      if (!Array.isArray(ids) || ids.length === 0) {
        throw new ParameterTypeInvalidError(
          "Danh sách ID ngành học không hợp lệ",
        );
      }
      await this.majorRepository.delete(ids);
    } catch (error) {
      if (this.config.app.env === "dev") {
        console.error("[MajorService.deleteMajor] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }
}

module.exports = MajorService;
