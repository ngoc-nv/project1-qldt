const defaultClassroomRepository = require("../repositories/classroom-repo");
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
 * Dữ liệu tạo hoặc cập nhật phòng học.
 * @typedef {Object} ClassroomInput
 * @property {string} [id] - Mã phòng học (bắt buộc khi tạo mới).
 * @property {number} capacity - Sức chứa tối đa của phòng (lớn hơn 0).
 */

/**
 * Xử lý nghiệp vụ cho thực thể phòng học (Classroom).
 */
class ClassroomService {
  /**
   * @param {Object} [deps.classroomRepository]
   * @param {Object} [deps.classRepository]
   * @param {Function} [deps.transactionQuery]
   * @param {Object} [deps.config]
   */
  constructor({
    classroomRepository = defaultClassroomRepository,
    classRepository = defaultClassRepository,
    transactionQuery = defaultTransactionQuery,
    config = defaultConfig,
  } = {}) {
    this.classroomRepository = classroomRepository;
    this.classRepository = classRepository;
    this.transactionQuery = transactionQuery;
    this.config = config;
  }

  /**
   * Tạo phòng học mới.
   *
   * @param {ClassroomInput} [data={}]
   * @returns {Promise<void>}
   * @throws {ParameterNotEnoughError|ParameterTypeInvalidError|ParameterValueInvalidError|UnknownError}
   */
  async createClassroom(data = {}) {
    try {
      const { id, capacity } = data;

      // Kiểm tra đầu vào
      if (!id || capacity === undefined || capacity === null) {
        throw new ParameterNotEnoughError(
          "Thiếu thông tin phòng học: id, capacity",
        );
      }

      if (typeof id !== "string" || typeof capacity !== "number") {
        throw new ParameterTypeInvalidError(
          "Kiểu dữ liệu của phòng học không hợp lệ",
        );
      }

      if (capacity <= 0 || Number.isNaN(capacity)) {
        throw new ParameterValueInvalidError("Sức chứa phòng không hợp lệ");
      }

      await this.classroomRepository.create({
        id: id.trim(),
        capacity,
      });
    } catch (error) {
      if (this.config.app.env === "dev") {
        console.error("[ClassroomService.createClassroom] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      // 23505: trùng mã phòng; 23514: vi phạm CHECK (capacity > 0); 22P02: sai định dạng kiểu dữ liệu.
      if (error.code === "23505") {
        throw new ParameterValueInvalidError("Phòng đã tồn tại");
      }
      if (error.code === "23514") {
        throw new ParameterValueInvalidError("Sức chứa phòng không hợp lệ");
      }
      if (error.code === "22P02") {
        throw new ParameterTypeInvalidError(
          "Dữ liệu có định dạng không hợp lệ",
        );
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Lấy toàn bộ danh sách phòng học kèm danh sách lớp liên quan.
   *
   * @returns {Promise<Array<import("../models/academic-model").Classroom>>}
   * @throws {UnknownError}
   */
  async getAllClassrooms() {
    try {
      const { result } = await this.classroomRepository.searchAll();
      return result || [];
    } catch (error) {
      if (this.config.app.env === "dev") {
        console.error("[ClassroomService.getAllClassrooms] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Tìm kiếm phòng học theo mã phòng (`id`), sức chứa tối thiểu (`minCapacity`), cả hai hoặc lấy tất cả.
   *
   * @param {string} [id] - Từ khóa mã phòng học.
   * @param {number} [minCapacity] - Sức chứa tối thiểu cần lọc.
   * @returns {Promise<Array<import("../models/academic-model").Classroom>>}
   * @throws {NoDataError|ParameterTypeInvalidError|UnknownError}
   */
  async getClassroomByOptions(id, minCapacity) {
    try {
      let data;
      const hasMinCapacity = minCapacity !== undefined && minCapacity !== null;
      if (typeof minCapacity === "number" && !Number.isNaN(minCapacity)) {
        throw new ParameterTypeInvalidError(
          "Kiểu dữ liệu của sức chứa tối thiểu không hợp lệ",
        );
      }

      if (id && hasMinCapacity) {
        data = await this.classroomRepository.searchByIdAndMinCapacity(
          id.trim(),
          minCapacity,
        );
      } else if (id) {
        data = await this.classroomRepository.searchById(id.trim());
      } else if (hasMinCapacity) {
        data = await this.classroomRepository.searchByMinCapacity(minCapacity);
      } else {
        data = await this.classroomRepository.searchAll();
      }

      const result = data?.result;
      if (!result || result.length === 0) {
        throw new NoDataError("Không tìm thấy phòng");
      }

      return result;
    } catch (error) {
      if (this.config.app.env === "dev") {
        console.error("[ClassroomService.getClassroomByOptions] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      if (error.code === "22P02") {
        throw new ParameterTypeInvalidError("Dữ liệu tìm kiếm không hợp lệ");
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Cập nhật sức chứa của phòng học khi phòng chưa được xếp lớp.
   *
   * @param {string} id - Mã phòng học.
   * @param {Pick<ClassroomInput, "capacity">} [data={}]
   * @returns {Promise<void>}
   * @throws {ParameterNotEnoughError|ParameterTypeInvalidError|ParameterValueInvalidError|NoDataError|UnknownError}
   */
  async updateClassroom(id, data = {}) {
    try {
      const { capacity } = data;
      if (!id || capacity === undefined || capacity === null) {
        throw new ParameterNotEnoughError("Thiếu dữ liệu phòng học");
      }
      if (typeof id !== "string" || typeof capacity !== "number") {
        throw new ParameterTypeInvalidError(
          "Kiểu dữ liệu phòng học không hợp lệ",
        );
      }
      if (capacity <= 0 || Number.isNaN(capacity)) {
        throw new ParameterValueInvalidError("Sức chứa phòng không hợp lệ");
      }

      const cleanId = id.trim();

      await this.transactionQuery(async (client) => {
        const found = await this.classroomRepository.findById(cleanId, client);
        const classroom = found?.result?.[0];
        if (!classroom) {
          throw new NoDataError("Không tìm thấy phòng");
        }

        // Chặn sửa sức chứa khi phòng đã có lớp để tránh vi phạm sức chứa hoặc lệch lịch xếp phòng.
        const numClass = classroom.classes?.length ?? 0;
        if (numClass > 0) {
          throw new ParameterValueInvalidError(
            "Không thể cập nhật vì phòng đang có lớp học",
          );
        }

        await this.classroomRepository.update(cleanId, { capacity }, client);
      });
    } catch (error) {
      if (this.config.app.env === "dev") {
        console.error("[ClassroomService.updateClassroom] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      if (error.code === "23514") {
        throw new ParameterValueInvalidError("Sức chứa phòng không hợp lệ");
      }
      if (error.code === "22P02") {
        throw new ParameterTypeInvalidError("Dữ liệu đầu vào không hợp lệ");
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Xóa danh sách phòng học theo `ids` nếu tất cả đều tồn tại và chưa có lớp học nào sử dụng.
   *
   * @param {Array<string>} ids - Danh sách mã phòng học cần xóa.
   * @returns {Promise<void>}
   * @throws {ParameterTypeInvalidError|NoDataError|ParameterValueInvalidError|UnknownError}
   */
  async deleteClassroom(ids) {
    try {
      if (!Array.isArray(ids) || ids.length === 0) {
        throw new ParameterTypeInvalidError(
          "Danh sách ID phòng học không hợp lệ",
        );
      }

      await this.transactionQuery(async (client) => {
        const busyRoomIds = [];
        const cleanIds = [];

        for (const rawId of ids) {
          if (typeof rawId !== "string" || !rawId.trim()) {
            throw new ParameterTypeInvalidError("ID phòng học không hợp lệ");
          }

          const cleanId = rawId.trim();
          cleanIds.push(cleanId);

          const found = await this.classroomRepository.findById(
            cleanId,
            client,
          );
          const classroom = found?.result?.[0];
          if (!classroom) {
            throw new NoDataError(`Không tìm thấy phòng với ID: ${cleanId}`);
          }

          const numClass = classroom.classes?.length ?? 0;
          if (numClass > 0) {
            busyRoomIds.push(cleanId);
          }
        }

        // Gom toàn bộ phòng đang có lớp để thông báo một lần trước khi thực hiện xóa.
        if (busyRoomIds.length > 0) {
          throw new ParameterValueInvalidError(
            `Không thể xóa phòng [${busyRoomIds.join(", ")}] vì đang có lớp học`,
          );
        }

        await this.classroomRepository.delete(cleanIds, client);
      });
    } catch (error) {
      if (this.config.app.env === "dev") {
        console.error("[ClassroomService.deleteClassroom] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      // 23503: foreign_key_violation (phòng vẫn đang được tham chiếu bởi bảng `classes`).
      if (error.code === "23503") {
        throw new ParameterValueInvalidError(
          "Tồn tại phòng vẫn đang có lớp học",
        );
      }
      throw new UnknownError(error.message);
    }
  }
}

module.exports = ClassroomService;
