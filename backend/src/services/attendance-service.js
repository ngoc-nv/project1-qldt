const defaultAttendanceRepository = require("../repositories/attendance-repo");
const defaultClassRepository = require("../repositories/class-repo");
const defaultScheduleRepository = require("../repositories/schedule-repo");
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
const { Lecturer } = require("../models/user-model");

const VALID_STATUSES = ["PRESENT", "ABSENT", "LATE", "EXCUSED"];

/**
 * Xử lý nghiệp vụ phiên điểm danh (AttendanceSession) và chi tiết điểm danh (AttendanceDetail).
 */
class AttendanceService {
  constructor({
    attendanceRepository = defaultAttendanceRepository,
    classRepository = defaultClassRepository,
    transactionQuery = defaultTransactionQuery,
    config = defaultConfig,
  } = {}) {
    this.attendanceRepository = attendanceRepository;
    this.classRepository = classRepository;
    this.scheduleRepository = defaultScheduleRepository;
    this.transactionQuery = transactionQuery;
    this.config = config;
  }

  /**
   * Chuẩn hóa chuỗi vai trò về chữ in hoa.
   */
  normalizeRole(role) {
    return typeof role === "string" ? role.toUpperCase() : "";
  }

  /**
   * Kiểm tra người thực hiện có quyền quản lý/điểm danh lớp học (`ADMIN`, `LECTURER` phụ trách lớp).
   */
  async ensureCanManageClass({ classId, actorId, role }, client) {
    const normalizedRole = this.normalizeRole(role);
    if (normalizedRole === "ADMIN") return;

    if (!actorId) {
      throw new ParameterNotEnoughError("Thiếu thông tin người thực hiện");
    }

    if (normalizedRole === "LECTURER") {
      const isLecturer = await this.classRepository.isLecturerInClass(
        classId,
        actorId,
        client,
      );
      if (!isLecturer) {
        throw new NotAccessError("Giảng viên không phụ trách lớp học này");
      }
      return;
    }

    throw new NotAccessError("Vai trò không có quyền thực hiện");
  }

  /**
   * Tạo phiên điểm danh mới cho một lịch học của lớp trong một tuần cụ thể.
   */
  async createSession({ classId, startScheduleId, weekNumber, actorId, role }) {
    try {
      const resolvedClassId = Number(classId);
      const resolvedScheduleId = Number(startScheduleId);
      const resolvedWeekNumber = Number(weekNumber);

      if (!classId || !resolvedScheduleId || !resolvedWeekNumber) {
        throw new ParameterNotEnoughError(
          "Thiếu thông tin của phiên điểm danh",
        );
      }

      if (
        !Number.isInteger(resolvedClassId) ||
        !Number.isInteger(resolvedScheduleId) ||
        resolvedScheduleId <= 0 ||
        !Number.isInteger(resolvedWeekNumber) ||
        resolvedWeekNumber <= 0
      ) {
        throw new ParameterTypeInvalidError(
          "Kiểu dữ liệu phiên điểm danh không hợp lệ",
        );
      }

      return await this.transactionQuery(async (client) => {
        const found = await this.classRepository.findById(
          resolvedClassId,
          client,
        );
        if (!found.result) {
          throw new NoDataError("Không tìm thấy lớp học");
        }
        const classObj = found.result[0];

        await this.ensureCanManageClass(
          { classId: resolvedClassId, actorId, role },
          client,
        );

        const matchedSchedule = (classObj.schedules || []).some(
          (item) => Number(item.startSchedule.id) === resolvedScheduleId,
        );
        if (!matchedSchedule) {
          throw new ParameterValueInvalidError(
            "Lịch học không thuộc lớp học này",
          );
        }

        const { result: classSchedule } =
          await this.scheduleRepository.findClassSchedule({
            classId,
            scheduleId: resolvedScheduleId,
          });
        const classScheduleId = classSchedule.id;

        const existed =
          await this.attendanceRepository.findSessionByScheduleAndWeek(
            {
              classScheduleId,
              weekNumber: resolvedWeekNumber,
            },
            client,
          );
        if (existed.result) {
          throw new ParameterValueInvalidError(
            "Phiên điểm danh cho tuần và lịch học này đã tồn tại",
          );
        }

        const { result } = await this.attendanceRepository.createSession(
          {
            classScheduleId,
            weekNumber: resolvedWeekNumber,
          },
          client,
        );
        return { attendanceSessionId: result.id };
      });
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[AttendanceService.createSession] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      if (error.code === "23505") {
        throw new ParameterValueInvalidError("Phiên điểm danh đã tồn tại");
      }
      if (error.code === "23503") {
        throw new ParameterValueInvalidError("Lịch học của lớp không tồn tại");
      }
      if (error.code === "22P02") {
        throw new ParameterTypeInvalidError(
          "Dữ liệu phiên điểm danh không hợp lệ",
        );
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Lấy danh sách phiên điểm danh của một lớp học nếu người dùng có quyền xem lớp đó.
   */
  async getSessionsByClass({ classId, actorId, role }) {
    try {
      const normalizedRole = this.normalizeRole(role);

      const found = await this.classRepository.findById(classId);
      if (!found.result) {
        throw new NoDataError("Không tìm thấy lớp học");
      }
      if (normalizedRole === "LECTURER") {
        const assigned = await this.classRepository.isLecturerInClass(
          classId,
          actorId,
        );
        if (!assigned) {
          throw new NotAccessError("Giáo viên không phụ trách lớp học này");
        }
      }

      const sessions =
        await this.attendanceRepository.findSessionsByClassId(classId);
      return sessions.result || [];
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[AttendanceService.getSessionsByClass] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Xóa danh sách phiên điểm danh theo `ids` sau khi kiểm tra quyền quản lý từng lớp tương ứng.
   */
  async deleteSessions(ids, { actorId, role } = {}) {
    try {
      if (!Array.isArray(ids) || ids.length === 0) {
        throw new ParameterTypeInvalidError(
          "Danh sách ID phiên điểm danh không hợp lệ",
        );
      }

      const cleanIds = ids.map((id) => Number(id));
      if (cleanIds.some((id) => !Number.isInteger(id))) {
        throw new ParameterTypeInvalidError("ID phiên điểm danh không hợp lệ");
      }

      await this.transactionQuery(async (client) => {
        for (const sessionId of cleanIds) {
          const found = await this.attendanceRepository.findSessionById(
            sessionId,
            client,
          );
          const session = found?.result?.[0];
          if (!session) {
            throw new NoDataError(
              `Không tìm thấy phiên điểm danh với ID: ${sessionId}`,
            );
          }

          const classId = session.classSchedule.class.id;
          await this.ensureCanManageClass({ classId, actorId, role }, client);
        }

        await this.attendanceRepository.deleteSessions(cleanIds, client);
      });
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[AttendanceService.deleteSessions] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      if (error.code === "23503") {
        throw new ParameterValueInvalidError(
          "Không thể xóa phiên điểm danh đang có dữ liệu liên quan",
        );
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Ghi nhận hoặc cập nhật trạng thái điểm danh cho danh sách sinh viên trong một phiên.
   */
  async recordAttendance({ classId, sessionId, records = [], actorId, role }) {
    try {
      const resolvedSessionId = Number(sessionId);
      if (
        !classId ||
        !resolvedSessionId ||
        !Array.isArray(records) ||
        records.length === 0
      ) {
        throw new ParameterNotEnoughError("Thiếu thông tin để cập nhật");
      }

      if (!Number.isInteger(resolvedSessionId) || resolvedSessionId <= 0) {
        throw new ParameterTypeInvalidError(
          "Kiểu dữ liệu điểm danh không hợp lệ",
        );
      }

      // Validate toàn bộ danh sách trước khi mở transaction để tránh ghi dở dang khi có bản ghi sai.
      for (const record of records) {
        const studentId = record.studentId;
        const status =
          typeof record.status === "string" ? record.status.toUpperCase() : "";

        if (!studentId || typeof studentId !== "string" || !studentId.trim()) {
          throw new ParameterTypeInvalidError("ID sinh viên không hợp lệ");
        }
        if (!VALID_STATUSES.includes(status)) {
          throw new ParameterValueInvalidError(
            `Trạng thái điểm danh không hợp lệ: ${record.status}`,
          );
        }
      }

      return await this.transactionQuery(async (client) => {
        const classFound = await this.classRepository.findById(classId, client);
        if (!classFound.result) {
          throw new NoDataError("Không tìm thấy lớp học");
        }

        await this.ensureCanManageClass(
          { classId: classId, actorId, role },
          client,
        );

        const sessionFound = await this.attendanceRepository.findSessionById(
          resolvedSessionId,
          client,
        );
        if (!sessionFound.result) {
          throw new NoDataError("Không tìm thấy phiên điểm danh");
        }
        const session = sessionFound.result[0];
        const sessionClassId = session.classSchedule.class.id;
        if (Number(sessionClassId) !== Number(classId)) {
          throw new ParameterValueInvalidError(
            "Phiên điểm danh không thuộc lớp học",
          );
        }

        for (const record of records) {
          const cleanStudentId = record.studentId.trim();
          const status = record.status.toUpperCase();

          const isEnrolled = await this.classRepository.isStudentInClass(
            classId,
            cleanStudentId,
            client,
          );
          if (!isEnrolled) {
            throw new ParameterValueInvalidError(
              `Sinh viên ${cleanStudentId} không thuộc lớp học`,
            );
          }

          await this.attendanceRepository.upsertDetail(
            {
              attendanceSessionId: resolvedSessionId,
              studentId: cleanStudentId,
              status,
            },
            client,
          );
        }
      });
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[AttendanceService.recordAttendance] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      if (error.code === "23503") {
        throw new ParameterValueInvalidError(
          "Phiên điểm danh hoặc sinh viên không tồn tại",
        );
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Lấy chi tiết điểm danh của một phiên (người quản lý lớp xem tất cả; sinh viên chỉ xem của bản thân).
   */
  async getDetailsBySession({ classId, sessionId, actorId, role }) {
    try {
      if (!classId || !sessionId) {
        throw new ParameterNotEnoughError("Thiếu classId hoặc sessionId");
      }

      const resolvedSessionId = Number(sessionId);
      const normalizedRole = this.normalizeRole(role);

      const sessionFound =
        await this.attendanceRepository.findSessionById(resolvedSessionId);
      if (!sessionFound.result) {
        throw new NoDataError("Không tìm thấy phiên điểm danh");
      }

      if (normalizedRole === "LECTURER" || normalizedRole === "ADMIN") {
        await this.ensureCanManageClass({
          classId,
          actorId,
          role: normalizedRole,
        });
        const details =
          await this.attendanceRepository.findDetailsBySessionId(
            resolvedSessionId,
          );
        return details.result || [];
      }

      if (normalizedRole === "STUDENT") {
        const enrolled = await this.classRepository.isStudentInClass(
          classId,
          actorId,
        );
        if (!enrolled) {
          throw new NotAccessError("Sinh viên không thuộc lớp học này");
        }
        const details =
          await this.attendanceRepository.findDetailsBySessionId(
            resolvedSessionId,
          );
        return (details.result || []).filter(
          (item) => item.student.id === actorId,
        );
      }

      throw new NotAccessError("Vai trò không có quyền xem chi tiết điểm danh");
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[AttendanceService.getDetailsBySession] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Lấy lịch sử điểm danh của một sinh viên trong một lớp học.
   */
  async getStudentHistoryInClass({ classId, studentId }) {
    try {
      if (!classId) {
        throw new ParameterNotEnoughError("Thiếu thông tin tìm kiếm");
      }

      if (!studentId || typeof studentId !== "string" || !studentId.trim()) {
        throw new ParameterNotEnoughError("Thiếu mã sinh viên cần tra cứu");
      }

      const cleanStudentId = studentId.trim();

      const enrolled = await this.classRepository.isStudentInClass(
        classId,
        cleanStudentId,
      );
      if (!enrolled) {
        throw new NotAccessError("Sinh viên không thuộc lớp học này");
      }
      // if (normalizedRole === "LECTURER") {
      //   await this.ensureCanManageClass({
      //     classId,
      //     actorId,
      //     role: normalizedRole,
      //   });
      // } else if (normalizedRole === "STUDENT") {

      // }

      const details =
        await this.attendanceRepository.findDetailsByStudentAndClass({
          studentId: cleanStudentId,
          classId,
        });
      return details.result || [];
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error(
          "[AttendanceService.getStudentHistoryInClass] Error:",
          error,
        );
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }
}

module.exports = AttendanceService;
