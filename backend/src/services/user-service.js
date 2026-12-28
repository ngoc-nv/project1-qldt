const defaultUserRepository = require("../repositories/user-repo");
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
const NotAccessError = require("../errors/not-access-error");
const UnknownError = require("../errors/unknown-error");

/**
 * Dữ liệu cập nhật người dùng tùy theo vai trò (`ADMIN` hoặc chính chủ `STUDENT`/`LECTURER`).
 * @typedef {Object} UpdateUserPayload
 * @property {string} [name] - Tên mới (chỉ `ADMIN` được phép cập nhật).
 * @property {string} [majorId] - Mã chuyên ngành mới (chỉ `ADMIN` được phép cập nhật).
 * @property {Object|string} [personalInfo] - Thông tin cá nhân mới (chỉ người dùng tự cập nhật cho chính mình).
 */

/**
 * Xử lý nghiệp vụ hồ sơ, tra cứu và cập nhật thông tin sinh viên (`Student`) và giảng viên (`Lecturer`).
 */
class UserService {
  /**
   * @param {Object} [deps.userRepository]
   * @param {Object} [deps.classRepository]
   * @param {Function} [deps.transactionQuery]
   * @param {Object} [deps.config]
   */
  constructor({
    userRepository = defaultUserRepository,
    classRepository = defaultClassRepository,
    transactionQuery = defaultTransactionQuery,
    config = defaultConfig,
  } = {}) {
    this.userRepository = userRepository;
    this.classRepository = classRepository;
    this.transactionQuery = transactionQuery;
    this.config = config;
  }

  /**
   * Xóa trường `personalInfo` trước khi trả hồ sơ cho các góc nhìn không được phép xem thông tin cá nhân riêng tư.
   *
   * @param {Object|null|undefined} entity
   * @returns {Object|null|undefined}
   * @private
   */
  _stripPersonalInfo(entity) {
    if (!entity) return entity;
    delete entity.personalInfo;
    return entity;
  }

  /**
   * Chuẩn hóa và lọc thông tin cá nhân cho một hoặc nhiều bản ghi người dùng.
   *
   * @param {Array<Object>|Object} users
   * @param {Object} [options={}]
   * @param {boolean} [options.includePersonalInfo=false]
   * @returns {Array<Object>}
   * @private
   */
  _formatUsersByAccess(users, { includePersonalInfo = false } = {}) {
    const list = Array.isArray(users) ? users : [users];
    if (includePersonalInfo) {
      return list;
    }
    return list.map((user) => this._stripPersonalInfo(user));
  }

  /**
   * Chuẩn hóa chuỗi vai trò về chữ in hoa.
   * @param {string} [role]
   * @returns {string}
   * @private
   */
  _normalizeRole(role) {
    return typeof role === "string" ? role.toUpperCase() : "";
  }

  /**
   * Lấy hồ sơ đầy đủ của người dùng hiện tại theo `id` và `role` (`STUDENT` hoặc `LECTURER`).
   *
   * @param {Object} [params={}]
   * @param {string} params.id - Mã định danh người dùng.
   * @param {string} params.role - Vai trò (`STUDENT` hoặc `LECTURER`).
   * @returns {Promise<import("../models/user-model").Student|import("../models/user-model").Lecturer>}
   * @throws {ParameterNotEnoughError|ParameterValueInvalidError|NoDataError|UnknownError}
   */
  async getMyProfile({ id, role } = {}) {
    try {
      if (!id || !role) {
        throw new ParameterNotEnoughError("Thiếu thông tin định danh");
      }

      const normalizedRole = this._normalizeRole(role);
      let found;

      if (normalizedRole === "STUDENT") {
        found = await this.userRepository.findStudentById(id);
      } else if (normalizedRole === "LECTURER") {
        found = await this.userRepository.findLecturerById(id);
      } else {
        throw new ParameterValueInvalidError("Vai trò không hợp lệ");
      }

      const profile = found?.result?.[0];
      if (!profile) {
        throw new NoDataError("Không tìm thấy hồ sơ người dùng");
      }

      return profile;
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[UserService.getMyProfile] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Lấy danh sách toàn bộ sinh viên (ẩn `personalInfo`).
   *
   * @returns {Promise<Array<import("../models/user-model").Student>>}
   * @throws {UnknownError}
   */
  async getAllStudents() {
    try {
      const { result } = await this.userRepository.searchAllStudents();
      return this._formatUsersByAccess(result || [], {
        includePersonalInfo: false,
      });
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[UserService.getAllStudents] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Tìm kiếm sinh viên theo `id`, `name`, cả hai hoặc lấy tất cả nếu không truyền điều kiện (ẩn `personalInfo`).
   *
   * @param {Object} [params={}]
   * @param {string} [params.id]
   * @param {string} [params.name]
   * @returns {Promise<Array<import("../models/user-model").Student>>}
   * @throws {NoDataError|UnknownError}
   */
  async searchStudents({ id, name } = {}) {
    try {
      let data;
      if (id && name) {
        data = await this.userRepository.searchStudentsByIdAndName({
          id,
          name,
        });
      } else if (id) {
        data = await this.userRepository.searchStudentsById(id);
      } else if (name) {
        data = await this.userRepository.searchStudentsByName(name);
      } else {
        data = await this.userRepository.searchAllStudents();
      }

      const students = data?.result;
      if (!students || students.length === 0) {
        throw new NoDataError("Không tìm thấy sinh viên");
      }

      return this._formatUsersByAccess(students, {
        includePersonalInfo: false,
      });
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[UserService.searchStudents] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Lấy danh sách toàn bộ giảng viên (ẩn `personalInfo`).
   *
   * @returns {Promise<Array<import("../models/user-model").Lecturer>>}
   * @throws {UnknownError}
   */
  async getAllLecturers() {
    try {
      const { result } = await this.userRepository.searchAllLecturers();
      return this._formatUsersByAccess(result || [], {
        includePersonalInfo: false,
      });
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[UserService.getAllLecturers] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Tìm kiếm giảng viên theo `id`, `name`, cả hai hoặc lấy tất cả nếu không truyền điều kiện (ẩn `personalInfo`).
   *
   * @param {Object} [params={}]
   * @param {string} [params.id]
   * @param {string} [params.name]
   * @returns {Promise<Array<import("../models/user-model").Lecturer>>}
   * @throws {NoDataError|UnknownError}
   */
  async searchLecturers({ id, name } = {}) {
    try {
      let data;
      if (id && name) {
        data = await this.userRepository.searchLecturersByIdAndName({
          id,
          name,
        });
      } else if (id) {
        data = await this.userRepository.searchLecturersById(id);
      } else if (name) {
        data = await this.userRepository.searchLecturersByName(name);
      } else {
        data = await this.userRepository.searchAllLecturers();
      }

      const lecturers = data?.result;
      if (!lecturers || lecturers.length === 0) {
        throw new NoDataError("Không tìm thấy giảng viên");
      }

      return this._formatUsersByAccess(lecturers, {
        includePersonalInfo: false,
      });
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[UserService.searchLecturers] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Lấy danh sách bạn học cùng lớp của sinh viên theo `classId` (loại trừ bản thân và ẩn `personalInfo`).
   *
   * @param {Object} params
   * @param {string} params.studentId - Mã sinh viên đang yêu cầu.
   * @param {number|string} params.classId - ID lớp học.
   * @returns {Promise<Array<Object>>}
   * @throws {ParameterNotEnoughError|NotAccessError|NoDataError|UnknownError}
   */
  async getClassmatesForStudent({ studentId, classId }) {
    try {
      if (!classId || !studentId) {
        throw new ParameterNotEnoughError("Thiếu ID lớp học hoặc ID sinh viên");
      }

      const enrolled = await this.classRepository.isStudentInClass(
        classId,
        studentId,
      );
      if (!enrolled) {
        throw new NotAccessError("Sinh viên không thuộc lớp học");
      }

      const found = await this.classRepository.findById(classId);
      const classObj = found?.result?.[0];
      if (!classObj) {
        throw new NoDataError("Không tìm thấy lớp học");
      }

      // Loại trừ chính sinh viên đang gọi khỏi danh sách bạn cùng lớp.
      const classmates = (classObj.students || []).filter(
        (st) => st.id !== studentId,
      );
      return this._formatUsersByAccess(classmates, {
        includePersonalInfo: false,
      });
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[UserService.getClassmatesForStudent] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Lấy thông tin giảng viên và trợ giảng của một lớp mà sinh viên đang theo học (ẩn `personalInfo`).
   *
   * @param {Object} params
   * @param {string} params.studentId - Mã sinh viên.
   * @param {number|string} params.classId - ID lớp học.
   * @returns {Promise<{ lecturer: Object|null, assistant: Object|null }>}
   * @throws {ParameterNotEnoughError|NotAccessError|NoDataError|UnknownError}
   */
  async getLecturersForStudent({ studentId, classId }) {
    try {
      if (!classId || !studentId) {
        throw new ParameterNotEnoughError("Thiếu ID lớp học hoặc ID sinh viên");
      }

      const enrolled = await this.classRepository.isStudentInClass(
        classId,
        studentId,
      );
      if (!enrolled) {
        throw new NotAccessError("Sinh viên không thuộc lớp học");
      }

      const found = await this.classRepository.findById(classId);
      const classObj = found?.result?.[0];
      if (!classObj) {
        throw new NoDataError("Không tìm thấy lớp học");
      }

      return {
        lecturer: classObj.lecturer
          ? this._stripPersonalInfo(classObj.lecturer)
          : null,
        assistant: classObj.assistant
          ? this._stripPersonalInfo(classObj.assistant)
          : null,
      };
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[UserService.getLecturersForStudent] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Lấy danh sách sinh viên trong lớp học mà giảng viên đang phụ trách (ẩn `personalInfo`).
   */
  async getStudentsInClass({ lecturerId, classId }) {
    try {
      if (!classId || !lecturerId) {
        throw new ParameterNotEnoughError(
          "Thiếu ID lớp học hoặc ID giảng viên",
        );
      }

      const assigned = await this.classRepository.isLecturerInClass(
        classId,
        lecturerId,
      );
      if (!assigned) {
        throw new NotAccessError("Giáo viên không thuộc lớp học");
      }

      const found = await this.classRepository.findById(classId);
      const classObj = found?.result?.[0];
      if (!classObj) {
        throw new NoDataError("Không tìm thấy lớp học");
      }

      return this._formatUsersByAccess(classObj.students || [], {
        includePersonalInfo: false,
      });
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[UserService.getStudentsForLecturer] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Lấy danh sách sinh viên trong tất cả các lớp học mà giảng viên đang phụ trách (ẩn `personalInfo`).
   */
  async getStudentsForLecturer(lecturerId) {
    try {
      if (!lecturerId) {
        throw new ParameterNotEnoughError("Thiếu ID ID giảng viên");
      }

      const found =
        await this.classRepository.findStudentsByTeacher(lecturerId);
      const students = found?.result?.[0];
      if (!students) {
        throw new NoDataError("Không tìm thấy sinh viên nào");
      }

      return this._formatUsersByAccess(students || [], {
        includePersonalInfo: false,
      });
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[UserService.getStudentsForLecturer] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Cập nhật thông tin người dùng theo phân quyền:
   * - `STUDENT` / `LECTURER`: chỉ được cập nhật `personalInfo` của chính mình (merge nếu cả cũ và mới là plain object).
   * - `ADMIN`: chỉ được cập nhật `name` và `majorId` của sinh viên/giảng viên mục tiêu.
   *
   * @param {string} actorId - ID người thực hiện thao tác.
   * @param {string} actorRole - Vai trò người thực hiện (`ADMIN`, `STUDENT`, `LECTURER`).
   * @param {Object} params
   * @param {string} params.targetId - ID người dùng bị cập nhật.
   * @param {UpdateUserPayload} [params.data={}]
   * @returns {Promise<*>}
   * @throws {ParameterNotEnoughError|ParameterTypeInvalidError|ParameterValueInvalidError|NoDataError|NotAccessError|UnknownError}
   */
  async updateUser(actorId, actorRole, { targetId, data = {} }) {
    try {
      const normalizedActorRole = this._normalizeRole(actorRole);
      if (!actorId || !normalizedActorRole) {
        throw new ParameterNotEnoughError("Thiếu thông tin phiên đăng nhập");
      }

      if (!targetId || typeof targetId !== "string" || !targetId.trim()) {
        throw new ParameterTypeInvalidError(
          "Kiểu dữ liệu của ID người dùng không hợp lệ",
        );
      }
      const normalizedTargetId = targetId.trim();

      if (
        normalizedActorRole === "STUDENT" ||
        normalizedActorRole === "LECTURER"
      ) {
        if (normalizedTargetId !== actorId) {
          throw new ParameterValueInvalidError(
            "Chỉ được phép cập nhật thông tin cá nhân của chính mình",
          );
        }

        const forbidden = ["id", "name", "majorId", "role"].filter(
          (k) => data[k] !== undefined,
        );
        if (forbidden.length > 0) {
          throw new ParameterValueInvalidError(
            `Không được phép cập nhật: ${forbidden.join(", ")}`,
          );
        }

        const personalInfo = data.personalInfo;
        if (personalInfo === undefined || personalInfo === null) {
          throw new ParameterNotEnoughError("Thiếu thông tin cá nhân cập nhật");
        }

        return await this.transactionQuery(async (client) => {
          if (normalizedActorRole === "STUDENT") {
            const found = await this.userRepository.findStudentById(
              normalizedTargetId,
              client,
            );
            const current = found?.result?.[0];
            if (!current) {
              throw new NoDataError("Không tìm thấy sinh viên");
            }

            const currentInfo = current.personalInfo;
            // Merge để giữ lại các trường cá nhân chưa sửa.
            const mergedPersonalInfo =
              typeof currentInfo === "object" &&
              currentInfo !== null &&
              typeof personalInfo === "object" &&
              !Array.isArray(personalInfo)
                ? { ...currentInfo, ...personalInfo }
                : personalInfo;

            await this.userRepository.updateStudent(
              normalizedTargetId,
              {
                name: current.name,
                majorId: current.major.id,
                personalInfo: mergedPersonalInfo,
              },
              client,
            );
          } else {
            const found = await this.userRepository.findLecturerById(
              normalizedTargetId,
              client,
            );
            const current = found?.result?.[0];
            if (!current) {
              throw new NoDataError("Không tìm thấy giảng viên");
            }

            const currentInfo = current.personalInfo;
            const mergedPersonalInfo =
              typeof currentInfo === "object" &&
              currentInfo !== null &&
              typeof personalInfo === "object" &&
              !Array.isArray(personalInfo)
                ? { ...currentInfo, ...personalInfo }
                : personalInfo;

            await this.userRepository.updateLecturer(
              normalizedTargetId,
              {
                name: current.name,
                majorId: current.major.id,
                personalInfo: mergedPersonalInfo,
              },
              client,
            );
          }
        });
      } else if (normalizedActorRole === "ADMIN") {
        // ADMIN quản lý thông tin học vụ/định danh hiển thị, không tự ý sửa thông tin cá nhân riêng tư.
        const forbidden = ["id", "personalInfo"].filter(
          (k) => data[k] !== undefined,
        );
        if (forbidden.length > 0) {
          throw new ParameterValueInvalidError(
            `ADMIN không được cập nhật: ${forbidden.join(", ")}`,
          );
        }

        const name = data.name;
        const majorId = data.majorId;

        if (name !== undefined && typeof name !== "string") {
          throw new ParameterTypeInvalidError(
            "Kiểu dữ liệu của tên người dùng không hợp lệ",
          );
        }
        if (majorId !== undefined && typeof majorId !== "string") {
          throw new ParameterTypeInvalidError(
            "Kiểu dữ liệu của ID chuyên ngành không hợp lệ",
          );
        }

        return await this.transactionQuery(async (client) => {
          let roleToUpdate;
          const st = await this.userRepository.findStudentById(
            normalizedTargetId,
            client,
          );
          const lec = await this.userRepository.findLecturerById(
            normalizedTargetId,
            client,
          );
          if (st?.result?.[0]) roleToUpdate = "STUDENT";
          else if (lec?.result?.[0]) roleToUpdate = "LECTURER";
          else throw new NoDataError("Không tìm thấy người dùng");

          if (roleToUpdate === "STUDENT") {
            const current = st.result[0];

            if (majorId !== current.major.id) {
              const hasClass = this.userRepository.findStudentById(current.id);
              if (hasClass) {
                throw new ParameterValueInvalidError(
                  "Không được đổi ngành vì sinh viên đã có lớp",
                );
              }
            }

            await this.userRepository.updateStudent(
              normalizedTargetId,
              {
                name: name !== undefined ? name.trim() : current.name,
                majorId:
                  majorId !== undefined ? majorId.trim() : current.major.id,
                personalInfo: current.personalInfo,
              },
              client,
            );
          }

          if (roleToUpdate === "LECTURER") {
            const current = lec.result[0];

            if (majorId !== current.major.id) {
              const hasClass = this.userRepository.findLecturerById(current.id);
              if (hasClass) {
                throw new ParameterValueInvalidError(
                  "Không được đổi ngành vì giảng viên đã có lớp",
                );
              }
            }

            await this.userRepository.updateLecturer(
              normalizedTargetId,
              {
                name: name !== undefined ? name.trim() : current.name,
                majorId:
                  majorId !== undefined ? majorId.trim() : current.major.id,
                personalInfo: current.personalInfo,
              },
              client,
            );
          }
        });
      } else {
        throw new NotAccessError("Vai trò người dùng không hợp lệ");
      }
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[UserService.updateUser] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      if (error.code === "23503") {
        throw new ParameterValueInvalidError("Chuyên ngành không tồn tại");
      }
      if (error.code === "22P02") {
        throw new ParameterTypeInvalidError("Dữ liệu cập nhật không hợp lệ");
      }
      throw new UnknownError(error.message);
    }
  }
}

module.exports = UserService;
