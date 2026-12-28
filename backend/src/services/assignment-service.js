const defaultAssignmentRepository = require("../repositories/assignment-repo");
const defaultClassRepository = require("../repositories/class-repo");
const {
  transactionQuery: defaultTransactionQuery,
} = require("../config/db-config");
const defaultConfig = require("../config/env-config");
const CustomError = require("../errors/base-error");
const ParameterNotEnoughError = require("../errors/parameter-not-enough-error");
const ParameterValueInvalidError = require("../errors/parameter-value-invalid-error");
const ParameterTypeInvalidError = require("../errors/parameter-type-invalid-error");
const NoDataError = require("../errors/no-data-error");
const NotAccessError = require("../errors/not-access-error");
const UnknownError = require("../errors/unknown-error");

/**
 * Ngữ cảnh người thực hiện thao tác.
 * @typedef {Object} ActorContext
 * @property {string} [actorId] - Mã tài khoản/người dùng đang thực hiện.
 * @property {"ADMIN"|"LECTURER"|"STUDENT"|string} [role] - Vai trò của người thực hiện.
 */

/**
 * Xử lý nghiệp vụ bài tập (Assignment) và nộp/chấm bài (AssignmentSubmission).
 */
class AssignmentService {
  /**
   * @param {Object} [deps.assignmentRepository]
   * @param {Object} [deps.classRepository]
   * @param {Function} [deps.transactionQuery]
   * @param {Object} [deps.config]
   */
  constructor({
    assignmentRepository = defaultAssignmentRepository,
    classRepository = defaultClassRepository,
    transactionQuery = defaultTransactionQuery,
    config = defaultConfig,
  } = {}) {
    this.assignmentRepository = assignmentRepository;
    this.classRepository = classRepository;
    this.transactionQuery = transactionQuery;
    this.config = config;
  }

  /**
   * Chuẩn hóa chuỗi vai trò về chữ in hoa để so sánh nhất quán.
   * @param {string} [role]
   * @returns {string}
   * @private
   */
  _normalizeRole(role) {
    return typeof role === "string" ? role.toUpperCase() : "";
  }

  /**
   * Kiểm tra người thực hiện là `ADMIN` hoặc là `LECTURER` đang phụ trách lớp học.
   *
   * @param {Object} params
   * @param {number} params.classId
   * @param {string} [params.actorId]
   * @param {string} [params.role]
   * @param {import("pg").PoolClient} [client]
   * @returns {Promise<void>}
   * @throws {ParameterNotEnoughError|NotAccessError}
   * @private
   */
  async _ensureLecturerOrAdmin({ classId, actorId, role }, client) {
    const normalizedRole = this._normalizeRole(role);
    if (normalizedRole === "ADMIN") return;

    if (!actorId) {
      throw new ParameterNotEnoughError("Thiếu thông tin người thực hiện");
    }

    if (normalizedRole === "LECTURER") {
      const assigned = await this.classRepository.isLecturerInClass(
        classId,
        actorId,
        client,
      );
      if (!assigned) {
        throw new NotAccessError("Giảng viên không phụ trách lớp học này");
      }
      return;
    }

    throw new NotAccessError("Vai trò không có quyền thực hiện");
  }

  /**
   * Tạo bài tập mới cho lớp học.
   */
  async createAssignment({
    classId,
    title,
    filePath,
    startTime,
    dueTime,
    actorId,
    role,
  }) {
    try {
      console.log(classId, title, filePath, startTime, dueTime);
      if (!classId || !title || !startTime || !dueTime || !filePath) {
        throw new ParameterNotEnoughError("Thiếu thông tin để tạo bài tập");
      }

      if (typeof title !== "string" || !title.trim()) {
        throw new ParameterTypeInvalidError(
          "Kiểu dữ liệu bài tập không hợp lệ",
        );
      }

      const startDate = new Date(startTime);
      const dueDate = new Date(dueTime);
      if (
        Number.isNaN(startDate.getTime()) ||
        Number.isNaN(dueDate.getTime())
      ) {
        throw new ParameterTypeInvalidError(
          "Định dạng startTime hoặc dueTime không hợp lệ",
        );
      }
      if (dueDate <= startDate) {
        throw new ParameterValueInvalidError(
          "Hạn nộp phải sau thời điểm bắt đầu",
        );
      }

      return await this.transactionQuery(async (client) => {
        const classFound = await this.classRepository.findById(classId, client);
        if (!classFound.result) {
          throw new NoDataError("Không tìm thấy lớp học");
        }

        await this._ensureLecturerOrAdmin({ classId, actorId, role }, client);

        await this.assignmentRepository.create(
          {
            classId,
            title: title.trim(),
            filePath,
            startTime: startDate,
            dueTime: dueDate,
          },
          client,
        );
      });
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[AssignmentService.createAssignment] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      if (error.code === "23503") {
        throw new ParameterValueInvalidError("Lớp học không tồn tại");
      }
      if (error.code === "22P02") {
        throw new ParameterTypeInvalidError("Dữ liệu bài tập không hợp lệ");
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Lấy danh sách bài tập của một lớp học nếu người dùng có quyền truy cập lớp đó.
   *
   * @param {Object} params
   * @param {string} params.classId - Mã lớp học.
   * @param {string} [params.actorId]
   * @param {string} [params.role]
   * @returns {Promise<Array<import("../models/assignment-model").Assignment>>}
   * @throws {ParameterTypeInvalidError|NoDataError|NotAccessError|UnknownError}
   */
  async getAssignmentsByClass({ classId, actorId, role }) {
    try {
      if (!classId) {
        throw new ParameterNotEnoughError("Không có ID lớp học");
      }

      const normalizedRole = this._normalizeRole(role);

      const classFound = await this.classRepository.findById(classId);
      if (!classFound.result) {
        throw new NoDataError("Không tìm thấy lớp học");
      }

      // Sinh viên chỉ xem được bài tập của lớp đã đăng ký; giảng viên chỉ xem lớp mình phụ trách.
      if (normalizedRole === "STUDENT") {
        const enrolled = await this.classRepository.isStudentInClass(
          classId,
          actorId,
        );
        if (!enrolled) {
          throw new NotAccessError("Sinh viên không thuộc lớp học này");
        }
      } else if (normalizedRole === "LECTURER") {
        const assigned = await this.classRepository.isLecturerInClass(
          classId,
          actorId,
        );
        if (!assigned) {
          throw new NotAccessError("Giáo viên không phụ trách lớp học này");
        }
      }

      const found = await this.assignmentRepository.findByClassId(classId);
      return found.result || [];
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error(
          "[AssignmentService.getAssignmentsByClass] Error:",
          error,
        );
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Lấy chi tiết một bài tập theo `assignmentId` sau khi kiểm tra quyền truy cập lớp.
   *
   * @param {number} assignmentId - ID bài tập.
   * @param {ActorContext} [context={}]
   * @returns {Promise<import("../models/assignment-model").Assignment>}
   * @throws {ParameterTypeInvalidError|NoDataError|NotAccessError|UnknownError}
   */
  async getAssignmentById(assignmentId, { actorId, role } = {}) {
    try {
      const resolvedId = Number(assignmentId);
      if (!Number.isInteger(resolvedId) || resolvedId <= 0) {
        throw new ParameterTypeInvalidError("ID bài tập không hợp lệ");
      }

      const found = await this.assignmentRepository.findById(resolvedId);
      if (!found.result) {
        throw new NoDataError("Không tìm thấy bài tập");
      }
      const assignment = found.result[0];

      const classId = assignment.class.id;
      const normalizedRole = this._normalizeRole(role);

      if (normalizedRole === "STUDENT") {
        const enrolled = await this.classRepository.isStudentInClass(
          classId,
          actorId,
        );
        if (!enrolled) {
          throw new NotAccessError("Sinh viên không thuộc lớp học này");
        }
      } else if (normalizedRole === "LECTURER") {
        const assigned = await this.classRepository.isLecturerInClass(
          classId,
          actorId,
        );
        if (!assigned) {
          throw new NotAccessError("Giáo viên không phụ trách lớp học này");
        }
      }

      return assignment;
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[AssignmentService.getAssignmentById] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Cập nhật thông tin bài tập (tiêu đề, tệp đính kèm, thời gian mở/hạn nộp).
   *
   * @param {number} assignmentId - ID bài tập.
   * @param {Object} [data={}] - Các trường cần cập nhật.
   * @param {string} [data.title]
   * @param {string|null} [data.filePath]
   * @param {Date} [data.startTime]
   * @param {Date} [data.dueTime]
   * @param {ActorContext} [context={}]
   * @returns {Promise<*>}
   * @throws {ParameterTypeInvalidError|ParameterValueInvalidError|NoDataError|NotAccessError|UnknownError}
   */
  async updateAssignment(assignmentId, data = {}, { actorId, role } = {}) {
    try {
      const resolvedId = Number(assignmentId);
      if (!Number.isInteger(resolvedId) || resolvedId <= 0) {
        throw new ParameterTypeInvalidError("ID bài tập không hợp lệ");
      }

      return await this.transactionQuery(async (client) => {
        const found = await this.assignmentRepository.findById(
          resolvedId,
          client,
        );
        if (!found.result) {
          throw new NoDataError("Không tìm thấy bài tập");
        }
        const current = found.result[0];

        const classId = String(current.class.id);
        await this._ensureLecturerOrAdmin({ classId, actorId, role }, client);

        const nextTitle =
          data.title !== undefined ? String(data.title).trim() : current.title;

        const nextFilePath =
          data.filePath !== undefined ? data.filePath : current.filePath;

        const nextStart =
          data.startTime !== undefined
            ? new Date(data.startTime)
            : new Date(current.startTime);
        const nextDue =
          data.dueTime !== undefined
            ? new Date(data.dueTime)
            : new Date(current.dueTime);

        if (
          Number.isNaN(nextStart.getTime()) ||
          Number.isNaN(nextDue.getTime())
        ) {
          throw new ParameterTypeInvalidError("Thời gian bài tập không hợp lệ");
        }
        if (nextDue <= nextStart) {
          throw new ParameterValueInvalidError(
            "Hạn nộp phải sau thời điểm bắt đầu",
          );
        }

        await this.assignmentRepository.update(
          resolvedId,
          {
            title: nextTitle,
            filePath: nextFilePath ?? null,
            startTime: nextStart,
            dueTime: nextDue,
          },
          client,
        );
      });
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[AssignmentService.updateAssignment] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      if (error.code === "22P02") {
        throw new ParameterTypeInvalidError("Dữ liệu cập nhật không hợp lệ");
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Xóa danh sách bài tập theo `ids` sau khi kiểm tra quyền ở từng lớp tương ứng.
   *
   * @param {Array<number>} ids - Danh sách ID bài tập.
   * @param {ActorContext} [context={}]
   * @returns {Promise<void>}
   * @throws {ParameterTypeInvalidError|ParameterValueInvalidError|NoDataError|NotAccessError|UnknownError}
   */
  async deleteAssignments(ids, { actorId, role } = {}) {
    try {
      if (!Array.isArray(ids) || ids.length === 0) {
        throw new ParameterTypeInvalidError(
          "Danh sách ID bài tập không hợp lệ",
        );
      }

      const cleanIds = ids.map((id) => Number(id));
      if (cleanIds.some((id) => !Number.isInteger(id) || id <= 0)) {
        throw new ParameterTypeInvalidError("ID bài tập không hợp lệ");
      }

      await this.transactionQuery(async (client) => {
        for (const id of cleanIds) {
          const found = await this.assignmentRepository.findById(id, client);
          if (!found.result) {
            throw new NoDataError(`Không tìm thấy bài tập với ID: ${id}`);
          }
          const assignment = found.result[0];

          const classId = assignment.class.id;
          await this._ensureLecturerOrAdmin({ classId, actorId, role }, client);
        }

        await this.assignmentRepository.delete(cleanIds, client);
      });
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[AssignmentService.deleteAssignments] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      // 23503: foreign_key_violation (nếu ràng buộc khóa ngoại chặn xóa khi đã có bài nộp).
      if (error.code === "23503") {
        throw new ParameterValueInvalidError(
          "Không thể xóa bài tập đã có bài nộp",
        );
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Sinh viên nộp hoặc nộp lại bài tập (tự động đánh dấu `LATE` nếu nộp sau hạn).
   *
   * @param {Object} params
   * @param {number} params.assignmentId - ID bài tập.
   * @param {string} params.studentId - Mã sinh viên nộp bài.
   * @param {string} params.filePath - Đường dẫn tệp nộp bài.
   * @param {string} [params.actorId] - Mã người gọi (phải khớp `studentId`).
   * @param {string} [params.role]
   * @returns {Promise<*>}
   * @throws {ParameterTypeInvalidError|ParameterNotEnoughError|ParameterValueInvalidError|NoDataError|NotAccessError|UnknownError}
   */
  async submitAssignment({ assignmentId, studentId, filePath, actorId, role }) {
    try {
      const resolvedAssignmentId = Number(assignmentId);
      if (
        !Number.isInteger(resolvedAssignmentId) ||
        resolvedAssignmentId <= 0
      ) {
        throw new ParameterTypeInvalidError("ID bài tập không hợp lệ");
      }

      const normalizedRole = this._normalizeRole(role);
      if (normalizedRole && normalizedRole !== "STUDENT") {
        throw new NotAccessError("Chỉ sinh viên mới có thể nộp bài tập");
      }

      if (!studentId || typeof studentId !== "string" || !studentId.trim()) {
        throw new ParameterNotEnoughError("Thiếu ID sinh viên nộp bài");
      }

      // Đảm bảo người dùng hiện tại chỉ nộp cho chính tài khoản của mình.
      if (studentId.trim() !== actorId) {
        throw new NotAccessError("Không được nộp bài hộ sinh viên khác");
      }

      if (!filePath || typeof filePath !== "string" || !filePath.trim()) {
        throw new ParameterNotEnoughError("Thiếu đường dẫn tệp nộp bài");
      }

      const cleanStudentId = studentId.trim();

      return await this.transactionQuery(async (client) => {
        const found = await this.assignmentRepository.findById(
          resolvedAssignmentId,
          client,
        );

        if (!found.result) {
          throw new NoDataError("Không tìm thấy bài tập");
        }
        const assignment = found.result[0];

        const classId = String(assignment.class.id);
        const enrolled = await this.classRepository.isStudentInClass(
          classId,
          cleanStudentId,
          client,
        );
        if (!enrolled) {
          throw new NotAccessError("Sinh viên không thuộc lớp học này");
        }

        const subFound =
          await this.assignmentRepository.findSubmissionByAssignmentAndStudent(
            { assignmentId: resolvedAssignmentId, studentId: cleanStudentId },
            client,
          );
        // Không cho sinh viên ghi đè bài đã được chấm điểm để tránh sai lệch kết quả đánh giá.
        if (subFound.result && subFound.result[0].status === "GRADED") {
          throw new NotAccessError("Bài làm đã được chấm điểm");
        }

        const now = new Date();
        const startAt = assignment.startTime ?? assignment.start_time;
        const dueAt = assignment.dueTime ?? assignment.due_time;

        if (startAt && now < new Date(startAt)) {
          throw new ParameterValueInvalidError("Chưa đến thời gian mở bài tập");
        }

        const isLate = dueAt && now > new Date(dueAt);
        const status = isLate ? "LATE" : "SUBMITTED";

        await this.assignmentRepository.upsertSubmission(
          {
            assignmentId: resolvedAssignmentId,
            studentId: cleanStudentId,
            status,
            filePath: filePath.trim(),
            grade: null,
          },
          client,
        );
      });
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[AssignmentService.submitAssignment] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      if (error.code === "23503") {
        throw new ParameterValueInvalidError(
          "Bài tập hoặc sinh viên không tồn tại",
        );
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Chấm điểm bài nộp của sinh viên (thang điểm 0 - 10).
   *
   * @param {Object} params
   * @param {number} params.assignmentId - ID bài tập.
   * @param {string} params.studentId - Mã sinh viên.
   * @param {number} params.grade - Điểm số từ 0 đến 10.
   * @param {string} [params.actorId]
   * @param {string} [params.role]
   * @returns {Promise<*>}
   * @throws {ParameterTypeInvalidError|ParameterNotEnoughError|ParameterValueInvalidError|NoDataError|NotAccessError|UnknownError}
   */
  async gradeSubmission({ assignmentId, studentId, grade, actorId, role }) {
    try {
      const resolvedAssignmentId = Number(assignmentId);
      const numericGrade = Number(grade);

      if (
        !Number.isInteger(resolvedAssignmentId) ||
        resolvedAssignmentId <= 0
      ) {
        throw new ParameterTypeInvalidError("ID bài tập không hợp lệ");
      }
      if (!studentId || typeof studentId !== "string" || !studentId.trim()) {
        throw new ParameterNotEnoughError("Thiếu ID sinh viên");
      }
      if (
        grade === undefined ||
        grade === null ||
        typeof grade === "boolean" ||
        grade === "" ||
        Number.isNaN(numericGrade) ||
        numericGrade < 0 ||
        numericGrade > 10
      ) {
        throw new ParameterValueInvalidError(
          "Điểm số phải là số hợp lệ trong khoảng 0 đến 10",
        );
      }

      const cleanStudentId = studentId.trim();

      return await this.transactionQuery(async (client) => {
        const found = await this.assignmentRepository.findById(
          resolvedAssignmentId,
          client,
        );
        if (!found.result) {
          throw new NoDataError("Không tìm thấy bài tập");
        }
        const assignment = found.result[0];

        const classId = String(assignment.class.id);
        await this._ensureLecturerOrAdmin({ classId, actorId, role }, client);

        const subFound =
          await this.assignmentRepository.findSubmissionByAssignmentAndStudent(
            { assignmentId: resolvedAssignmentId, studentId: cleanStudentId },
            client,
          );
        if (!subFound.result) {
          throw new NoDataError("Không tìm thấy bài nộp của sinh viên");
        }
        const submit = subFound.result[0];
        if (submit.status === "NOT_SUBMITTED") {
          throw new NotAccessError("Sinh viên chưa nộp bài");
        }

        await this.assignmentRepository.gradeSubmission(
          {
            assignmentId: resolvedAssignmentId,
            studentId: cleanStudentId,
            status: "GRADED",
            grade: numericGrade,
          },
          client,
        );
      });
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[AssignmentService.gradeSubmission] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Lấy danh sách bài nộp của bài tập (giảng viên/admin xem tất cả; sinh viên chỉ xem bài nộp của mình).
   */
  async getSubmissions({ assignmentId, actorId, role }) {
    try {
      const resolvedAssignmentId = Number(assignmentId);
      if (
        !Number.isInteger(resolvedAssignmentId) ||
        resolvedAssignmentId <= 0
      ) {
        throw new ParameterTypeInvalidError("ID bài tập không hợp lệ");
      }

      const found =
        await this.assignmentRepository.findById(resolvedAssignmentId);
      if (!found.result) {
        throw new NoDataError("Không tìm thấy bài tập");
      }
      const assignment = found.result[0];

      const classId = String(assignment.class.id);
      const normalizedRole = this._normalizeRole(role);

      if (normalizedRole === "LECTURER" || normalizedRole === "ADMIN") {
        await this._ensureLecturerOrAdmin(
          { classId, actorId, role },
          undefined,
        );
        const subs =
          await this.assignmentRepository.findSubmissionsByAssignmentId(
            resolvedAssignmentId,
          );
        return subs.result || [];
      }

      if (normalizedRole === "STUDENT") {
        const enrolled = await this.classRepository.isStudentInClass(
          classId,
          actorId,
        );
        if (!enrolled) {
          throw new NotAccessError("Sinh viên không thuộc lớp học này");
        }
        const sub =
          await this.assignmentRepository.findSubmissionByAssignmentAndStudent({
            assignmentId: resolvedAssignmentId,
            studentId: actorId,
          });
        return sub.result || [];
      }

      throw new NotAccessError("Vai trò không có quyền xem bài nộp");
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[AssignmentService.getSubmissions] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }
}

module.exports = AssignmentService;
