const defaultCourseRepository = require("../repositories/course-repo");
const defaultClassRepository = require("../repositories/class-repo");
const defaultConfig = require("../config/env-config");
const {
  transactionQuery: defaultTransactionQuery,
} = require("../config/db-config");
const ParameterNotEnoughError = require("../errors/parameter-not-enough-error");
const ParameterValueInvalidError = require("../errors/parameter-value-invalid-error");
const ParameterTypeInvalidError = require("../errors/parameter-type-invalid-error");
const NoDataError = require("../errors/no-data-error");
const UnknownError = require("../errors/unknown-error");
const NotAccessError = require("../errors/not-access-error");
const CustomError = require("../errors/base-error");

/**
 * Dữ liệu tạo môn học mới.
 * @typedef {Object} CreateCourseInput
 * @property {string} id - Mã môn học (kiểu TEXT trong DB).
 * @property {string} name - Tên môn học.
 * @property {number} credit - Số tín chỉ (lớn hơn 0).
 * @property {Array<string>} majorIds - Danh sách mã chuyên ngành liên kết.
 */

/**
 * Dữ liệu cập nhật môn học.
 * @typedef {Object} UpdateCourseInput
 * @property {string} [name] - Tên môn học mới.
 * @property {number} [credit] - Số tín chỉ mới (lớn hơn 0).
 * @property {Array<string>} [majorIds] - Danh sách mã chuyên ngành mới.
 */

/**
 * Dữ liệu tài liệu học tập đầu vào.
 * @typedef {Object} LearningMaterialInput
 * @property {number} [id] - ID tài liệu nếu có.
 * @property {string} title - Tiêu đề tài liệu.
 * @property {string} filePath - Đường dẫn file tài liệu.
 */

/**
 * Xử lý nghiệp vụ cho môn học (Course) và tài liệu học tập (LearningMaterial).
 */
class CourseService {
  /**
   * @param {Object} [deps.courseRepository]
   * @param {Object} [deps.classRepository]
   * @param {Function} [deps.transactionQuery]
   * @param {Object} [deps.config]
   */
  constructor({
    courseRepository = defaultCourseRepository,
    classRepository = defaultClassRepository,
    transactionQuery = defaultTransactionQuery,
    config = defaultConfig,
  } = {}) {
    this.courseRepository = courseRepository;
    this.classRepository = classRepository;
    this.transactionQuery = transactionQuery;
    this.config = config;
  }

  /**
   * Loại bỏ thông tin tài liệu học tập khỏi đối tượng môn học khi trả về cho vai trò ADMIN.
   * @param {Object} course
   * @returns {Object}
   * @private
   */
  _sanitizeCourseForAdmin(course) {
    if (!course) return course;
    const plain = { ...course };
    delete plain.learningMaterials;
    return plain;
  }

  /**
   * Định dạng danh sách môn học theo quyền (`role`) của người gọi.
   * @param {Array<Object>|Object} courses
   * @param {string} [role]
   * @returns {Array<Object>}
   * @private
   */
  _formatCoursesByRole(courses, role) {
    const list = Array.isArray(courses) ? courses : [courses];
    if (role === "ADMIN") {
      return list.map((item) => this._sanitizeCourseForAdmin(item));
    }
    return list;
  }

  /**
   * Tạo môn học mới và gán vào các chuyên ngành tương ứng.
   *
   * @param {CreateCourseInput} [data={}]
   * @returns {Promise<void>}
   * @throws {ParameterNotEnoughError|ParameterTypeInvalidError|ParameterValueInvalidError|UnknownError}
   */
  async createCourse(data = {}) {
    try {
      console.log(JSON.stringify(data));
      const { id, name, credit, majorIds } = data;

      if (!name || credit === undefined || credit === null || !majorIds) {
        throw new ParameterNotEnoughError("Thiếu thông tin môn học");
      }

      if (
        typeof id !== "string" ||
        typeof name !== "string" ||
        typeof credit !== "number" ||
        !Array.isArray(majorIds)
      ) {
        throw new ParameterTypeInvalidError(
          "Kiểu dữ liệu môn học không hợp lệ",
        );
      }

      if (credit <= 0 || Number.isNaN(credit)) {
        throw new ParameterValueInvalidError("Số tín chỉ không hợp lệ");
      }

      await this.transactionQuery(async (client) => {
        await this.courseRepository.create(
          {
            id: id.trim(),
            name: name.trim(),
            credit,
            majorIds,
          },
          client,
        );
      });
    } catch (error) {
      if (this.config.app.env === "dev") {
        console.error("[CourseService.createCourse] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      // 23505: trùng khóa chính/unique; 23503: khóa ngoại ngành không tồn tại; 23514: vi phạm CHECK constraint.
      if (error.code === "23505") {
        throw new ParameterValueInvalidError("Mã môn học đã tồn tại");
      }
      if (error.code === "23503" || error.code === "23514") {
        throw new ParameterValueInvalidError(
          "Ngành hoặc số tín chỉ không hợp lệ",
        );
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
   * Lấy toàn bộ danh sách môn học theo vai trò người dùng.
   */
  async getAllCourses({ role } = {}) {
    try {
      const { result } = await this.courseRepository.searchAll();
      return this._formatCoursesByRole(result || [], role);
    } catch (error) {
      if (this.config.app.env === "dev") {
        console.error("[CourseService.getAllCourses] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Tìm kiếm môn học theo `id`, `name`, cả hai hoặc lấy tất cả nếu không truyền điều kiện.
   *
   * @param {Object} [options={}]
   * @param {string} [options.id] - Mã hoặc từ khóa mã môn học.
   * @param {string} [options.name] - Từ khóa tên môn học.
   * @param {string} [options.role] - Vai trò người gọi để lọc dữ liệu trả về.
   * @returns {Promise<Array<Object>>}
   * @throws {NoDataError|ParameterTypeInvalidError|UnknownError}
   */
  async getCourseByOptions({ id, name, role } = {}) {
    try {
      let data;
      if (id && name) {
        data = await this.courseRepository.searchByIdAndName({ id, name });
      } else if (id) {
        data = await this.courseRepository.findById(id);
      } else if (name) {
        data = await this.courseRepository.searchByName(name);
      } else {
        data = await this.courseRepository.searchAll();
      }

      const courses = data?.result;
      if (!courses || courses.length === 0) {
        throw new NoDataError("Không tìm thấy môn học");
      }

      return this._formatCoursesByRole(courses, role);
    } catch (error) {
      if (this.config.app.env === "dev") {
        console.error("[CourseService.getCourseByOptions] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      if (error.code === "22P02") {
        throw new ParameterTypeInvalidError(
          "Kiểu dữ liệu tìm kiếm không hợp lệ",
        );
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Cập nhật thông tin môn học và đồng bộ danh sách chuyên ngành nếu có thay đổi.
   *
   * @param {string} id - Mã môn học cần cập nhật.
   * @param {UpdateCourseInput} [data={}]
   * @returns {Promise<void>}
   * @throws {ParameterNotEnoughError|ParameterTypeInvalidError|ParameterValueInvalidError|NoDataError|UnknownError}
   */
  async updateCourse(id, data = {}) {
    try {
      if (!id) {
        throw new ParameterNotEnoughError("Không có ID môn học");
      }
      if (typeof id !== "string") {
        throw new ParameterTypeInvalidError(
          "Kiểu dữ liệu của ID môn học không hợp lệ",
        );
      }

      if (data.name !== undefined && typeof data.name !== "string") {
        throw new ParameterTypeInvalidError(
          "Kiểu dữ liệu của tên môn học không hợp lệ",
        );
      }
      if (data.credit !== undefined && typeof data.credit !== "number") {
        throw new ParameterTypeInvalidError(
          "Kiểu dữ liệu của số tín chỉ không hợp lệ",
        );
      }

      const found = await this.courseRepository.findById(id);
      const existingCourse = found?.result?.[0];
      if (!existingCourse) {
        throw new NoDataError("Không tìm thấy môn học");
      }

      const nextName =
        data.name !== undefined ? data.name.trim() : existingCourse.name;
      const nextCredit =
        data.credit !== undefined ? data.credit : existingCourse.credit;
      const isChangingCredit = nextCredit !== existingCourse.credit;

      const hasMajorInput = data.majorIds !== undefined;
      const nextMajorIds = hasMajorInput
        ? Array.isArray(data.majorIds)
          ? data.majorIds
          : null
        : null;

      if (hasMajorInput && nextMajorIds === null) {
        throw new ParameterTypeInvalidError(
          "Kiểu dữ liệu danh sách ngành không hợp lệ",
        );
      }

      // Chuẩn hóa và sắp xếp để so sánh tập ngành cũ/mới không phụ thuộc thứ tự phần tử.
      const existingMajorIds = (existingCourse.majors || [])
        .map((m) => m.id)
        .sort();
      const normalizedNextMajorIds = nextMajorIds
        ? [...new Set(nextMajorIds)].sort()
        : null;
      const isChangingMajors =
        normalizedNextMajorIds !== null &&
        JSON.stringify(existingMajorIds) !==
          JSON.stringify(normalizedNextMajorIds);

      const hasClasses =
        Array.isArray(existingCourse.classes) &&
        existingCourse.classes.length > 0;

      // Đổi ngành hoặc tín chỉ chỉ được phép khi môn chưa có lớp học để tránh lệch dữ liệu lớp/tín chỉ.
      if ((isChangingCredit || isChangingMajors) && hasClasses) {
        throw new ParameterValueInvalidError(
          "Không thể cập nhật ngành hoặc tín chỉ khi môn học đã có lớp",
        );
      }

      if (!nextName) {
        throw new ParameterValueInvalidError("Tên môn học không hợp lệ");
      }
      if (nextCredit <= 0 || Number.isNaN(nextCredit)) {
        throw new ParameterValueInvalidError("Số tín chỉ không hợp lệ");
      }

      await this.transactionQuery(async (client) => {
        await this.courseRepository.update(
          id,
          { name: nextName, credit: nextCredit },
          client,
        );

        if (isChangingMajors) {
          await this.courseRepository.syncMajors(
            id,
            normalizedNextMajorIds,
            client,
          );
        }
      });
    } catch (error) {
      if (this.config.app.env === "dev") {
        console.error("[CourseService.updateCourse] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      if (error.code === "22P02") {
        throw new ParameterTypeInvalidError(
          "Kiểu dữ liệu cập nhật không hợp lệ",
        );
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Xóa các môn học theo danh sách `ids` khi môn không có lớp và không thuộc chuyên ngành nào.
   *
   * @param {Array<string>} ids - Danh sách mã môn học cần xóa.
   * @returns {Promise<void>}
   * @throws {ParameterTypeInvalidError|NoDataError|ParameterValueInvalidError|UnknownError}
   */
  async deleteCourses(ids) {
    try {
      if (!Array.isArray(ids) || ids.length === 0) {
        throw new ParameterTypeInvalidError(
          "Danh sách ID môn học không hợp lệ",
        );
      }

      // Kiểm tra song song trên pool trước để giảm thời gian chờ đọc DB.
      await Promise.all(
        ids.map(async (courseId) => {
          const found = await this.courseRepository.findById(courseId);
          const course = found?.result?.[0];
          if (!course) {
            throw new NoDataError(`Không tìm thấy môn học với ID: ${courseId}`);
          }

          const hasClasses =
            Array.isArray(course.classes) && course.classes.length > 0;
          const hasMajors =
            Array.isArray(course.majors) && course.majors.length > 0;

          // Chỉ được xóa khi không có lớp và không thuộc chuyên ngành nào.
          if (hasClasses || hasMajors) {
            throw new ParameterValueInvalidError(
              `Không thể xóa môn học ${courseId} vì đang có lớp hoặc thuộc về chuyên ngành`,
            );
          }
        }),
      );

      await this.courseRepository.delete(ids);
    } catch (error) {
      if (this.config.app.env === "dev") {
        console.error("[CourseService.deleteCourses] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }

  async getAllLearningMaterials(courseId, { actorId, role }) {
    try {
      if (role == "LECTURER") {
        // Kiểm tra giảng viên có đang phụ trách ít nhất một lớp thuộc môn học không.
        const isTeachingCourse = await this.classRepository.hasLecturerInCourse(
          {
            courseId,
            lecturerId: actorId,
          },
        );
        if (!isTeachingCourse) {
          throw new NotAccessError(
            "Giảng viên không phụ trách lớp học nào thuộc môn học này",
          );
        }
      }

      const { result } = await this.courseRepository.getAllMaterials(courseId);
      return result;
    } catch (error) {
      if (this.config.app.env === "dev") {
        console.error("[CourseService.getAllLearningMaterials] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Thêm tài liệu học tập dùng chung cho môn học nếu giảng viên có phụ trách lớp thuộc môn đó.
   */
  async addLearningMaterial(courseId, data = {}, lecturerId) {
    try {
      if (!courseId || !data.title || !data.filePath) {
        throw new ParameterNotEnoughError("Thiếu thông tin tài liệu");
      }

      if (
        typeof courseId !== "string" ||
        typeof data.title !== "string" ||
        typeof data.filePath !== "string"
      ) {
        throw new ParameterTypeInvalidError(
          "Kiểu dữ liệu của thông tin tài liệu học tập không hợp lệ",
        );
      }

      const found = await this.courseRepository.findById(courseId);
      if (!found?.result || found.result.length === 0) {
        throw new NoDataError("Không tìm thấy môn học");
      }

      // Kiểm tra giảng viên có đang phụ trách ít nhất một lớp thuộc môn học không.
      const isTeachingCourse = await this.classRepository.hasLecturerInCourse({
        courseId,
        lecturerId,
      });
      if (!isTeachingCourse) {
        throw new NotAccessError(
          "Giảng viên không phụ trách lớp học nào thuộc môn học này",
        );
      }

      await this.courseRepository.addMaterial({
        courseId: courseId,
        title: data.title.trim(),
        filePath: data.filePath.trim(),
      });
    } catch (error) {
      if (this.config.app.env === "dev") {
        console.error("[CourseService.addLearningMaterial] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      if (error.code === "23503") {
        throw new ParameterValueInvalidError("Môn học không tồn tại");
      }
      throw new UnknownError(error.message);
    }
  }

  async updateLearningMaterial(courseId, data = {}, lecturerId) {
    try {
      if (!courseId || !data.title || !data.filePath) {
        throw new ParameterNotEnoughError("Thiếu thông tin tài liệu");
      }

      if (
        typeof courseId !== "string" ||
        typeof data.title !== "string" ||
        typeof data.filePath !== "string"
      ) {
        throw new ParameterTypeInvalidError(
          "Kiểu dữ liệu của thông tin tài liệu học tập không hợp lệ",
        );
      }

      const found = await this.courseRepository.findById(courseId);
      if (!found?.result || found.result.length === 0) {
        throw new NoDataError("Không tìm thấy môn học");
      }

      // Kiểm tra giảng viên có đang phụ trách ít nhất một lớp thuộc môn học không.
      const isTeachingCourse = await this.classRepository.hasLecturerInCourse({
        courseId,
        lecturerId,
      });
      if (!isTeachingCourse) {
        throw new NotAccessError(
          "Giảng viên không phụ trách lớp học nào thuộc môn học này",
        );
      }

      await this.courseRepository.updateMaterial({
        id: data.id,
        title: data.title.trim(),
        filePath: data.filePath.trim(),
      });
    } catch (error) {
      if (this.config.app.env === "dev") {
        console.error("[CourseService.updateLearningMaterial] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      if (error.code === "23503") {
        throw new ParameterValueInvalidError("Môn học không tồn tại");
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Xóa danh sách tài liệu học tập của môn học nếu giảng viên có phụ trách lớp thuộc môn đó.
   */
  async deleteLearningMaterials(courseId, ids, lecturerId) {
    try {
      if (!Array.isArray(ids) || ids.length === 0) {
        throw new ParameterTypeInvalidError(
          "Danh sách ID tài liệu học tập không hợp lệ",
        );
      }

      // Kiểm tra giảng viên có đang phụ trách ít nhất một lớp thuộc môn học không.
      const isTeachingCourse = await this.classRepository.hasLecturerInCourse({
        courseId,
        lecturerId,
      });
      if (!isTeachingCourse) {
        throw new NotAccessError(
          "Giảng viên không phụ trách lớp học nào thuộc môn học này",
        );
      }

      await this.courseRepository.deleteMaterials(ids);
    } catch (error) {
      if (this.config.app.env === "dev") {
        console.error("[CourseService.deleteLearningMaterials] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }
}

module.exports = CourseService;
