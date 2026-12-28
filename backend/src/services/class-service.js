const defaultClassRepository = require("../repositories/class-repo");
const defaultCourseRepository = require("../repositories/course-repo");
const defaultClassroomRepository = require("../repositories/classroom-repo");
const defaultUserRepository = require("../repositories/user-repo");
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

/**
 * Xử lý nghiệp vụ quản lý lớp học, phân công giảng viên/trợ giảng, xếp lịch và đăng ký sinh viên.
 */
class ClassService {
  constructor({
    classRepository = defaultClassRepository,
    courseRepository = defaultCourseRepository,
    classroomRepository = defaultClassroomRepository,
    userRepository = defaultUserRepository,
    scheduleRepository = defaultScheduleRepository,
    transactionQuery = defaultTransactionQuery,
    config = defaultConfig,
  } = {}) {
    this.classRepository = classRepository;
    this.courseRepository = courseRepository;
    this.classroomRepository = classroomRepository;
    this.userRepository = userRepository;
    this.scheduleRepository = scheduleRepository;
    this.transactionQuery = transactionQuery;
    this.config = config;
  }

  /**
   * Xóa thông tin cá nhân riêng tư (`personalInfo`) trước khi trả dữ liệu cho người không có quyền `ADMIN`.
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
   * Lọc `personalInfo` trên giảng viên, trợ giảng và danh sách sinh viên của lớp nếu không phải `ADMIN`.
   *
   * @param {Object|null|undefined} classObj
   * @param {string} [role]
   * @returns {Object|null|undefined}
   * @private
   */
  _formatClassByRole(classObj, role) {
    if (!classObj) return classObj;

    if (role !== "ADMIN") {
      if (classObj.lecturer) {
        classObj.lecturer = this._stripPersonalInfo(classObj.lecturer);
      }
      if (classObj.assistant) {
        classObj.assistant = this._stripPersonalInfo(classObj.assistant);
      }
      if (Array.isArray(classObj.students)) {
        classObj.students = classObj.students.map((st) =>
          this._stripPersonalInfo(st),
        );
      }
    }

    return classObj;
  }

  /**
   * Kiểm tra tính hợp lệ của các ca học (`scheduleId`, `periodsCount`), không vượt ranh giới buổi sáng/chiều
   * và không trùng lịch phòng học hay giảng viên.
   *
   * @param {Object} params
   * @param {string|null} [params.classroomId=null]
   * @param {string|null} [params.lecturerId=null]
   * @param {Array<import("../repositories/class-repo").ClassScheduleSyncItem>} [params.scheduleItems=[]]
   * @param {Array<string|number>} [params.excludedClass=[]]
   * @param {import("pg").PoolClient} [client]
   * @returns {Promise<void>}
   * @throws {NoDataError|ParameterTypeInvalidError|ParameterValueInvalidError}
   */
  async validateScheduleAvailability(
    { classroomId, lecturerId, scheduleItems = [], excludedClass = [] },
    client,
  ) {
    const seen = new Set();
    for (const item of scheduleItems) {
      const { scheduleId, periodsCount } = item;
      for (let i = 0; i < periodsCount; i++) {
        if (seen.has(scheduleId + i)) {
          throw new ParameterValueInvalidError(
            "Có va chạm giữa các khoảng thời gian",
          );
        }
        seen.add(scheduleId + i);
      }
    }

    const configResult = await this.scheduleRepository.getConfig(client);
    const scheduleConfig = configResult?.result;
    if (!scheduleConfig) {
      throw new NoDataError("Chưa có cấu hình lịch");
    }

    const numScheduleMorning = Number(scheduleConfig.numScheduleMorning);
    const numScheduleAfternoon = Number(scheduleConfig.numScheduleAfternoon);
    const totalPerDay = numScheduleMorning + numScheduleAfternoon;

    for (const scheduleItem of scheduleItems) {
      const scheduleId = Number(scheduleItem.scheduleId);
      const periodsCount = Number(scheduleItem.periodsCount);

      if (
        !Number.isInteger(scheduleId) ||
        scheduleId <= 0 ||
        !Number.isInteger(periodsCount) ||
        periodsCount <= 0
      ) {
        throw new ParameterTypeInvalidError(
          "Dữ liệu scheduleId hoặc periodsCount không hợp lệ",
        );
      }

      // Vị trí tiết bắt đầu trong ngày (1..totalPerDay) và tiết kết thúc.
      const startSlot = ((scheduleId - 1) % totalPerDay) + 1;
      const endSlot = startSlot + periodsCount - 1;

      const isMorningStart = startSlot <= numScheduleMorning;
      // Chặn tiết học tràn từ ca sáng sang ca chiều hoặc vượt quá tổng số ca trong ngày.
      const crossesMorningToAfternoon =
        isMorningStart && endSlot > numScheduleMorning;
      const exceedsDaySlots = !isMorningStart && endSlot > totalPerDay;

      if (crossesMorningToAfternoon || exceedsDaySlots) {
        throw new ParameterValueInvalidError(
          "Khoảng thời gian diễn ra lớp học không hợp lệ",
        );
      }

      if (
        classroomId &&
        (await this.classRepository.isClassroomScheduleConflicts(
          classroomId,
          { scheduleId, periodsCount, excludedClass },
          client,
        ))
      ) {
        throw new ParameterValueInvalidError(
          "Phòng học đã được sử dụng trong khung lịch đã chọn",
        );
      }
      if (
        lecturerId &&
        (await this.classRepository.isLecturerScheduleConflicts(
          lecturerId,
          { scheduleId, periodsCount, excludedClass },
          client,
        ))
      ) {
        throw new ParameterValueInvalidError(
          "Giảng viên đã có lịch dạy trùng với khung lịch đã chọn",
        );
      }
    }
  }

  /**
   * Tạo lớp học mới, gán giảng viên chính và đồng bộ lịch học trong một transaction.
   */
  async createClass(data = {}) {
    try {
      const {
        courseId,
        classroomId,
        maxStudents,
        lecturerId,
        assistantId,
        scheduleItems,
      } = data;

      if (
        !courseId ||
        !classroomId ||
        maxStudents === undefined ||
        maxStudents === null ||
        !lecturerId ||
        !scheduleItems
      ) {
        throw new ParameterNotEnoughError("Thiếu thông tin lớp học");
      }

      if (
        typeof courseId !== "string" ||
        typeof classroomId !== "string" ||
        typeof maxStudents !== "number" ||
        typeof lecturerId !== "string" ||
        !Array.isArray(scheduleItems)
      ) {
        throw new ParameterTypeInvalidError(
          "Kiểu dữ liệu lớp học không hợp lệ",
        );
      }

      if (scheduleItems.length === 0) {
        throw new ParameterValueInvalidError("Chưa có lịch học cho lớp");
      }

      const cleanCourseId = courseId.trim();
      const cleanClassroomId = classroomId.trim();
      const cleanLecturerId = lecturerId.trim();
      const cleanAssistantId = assistantId ? assistantId.trim() : null;

      return await this.transactionQuery(async (client) => {
        const courseFound = await this.courseRepository.findById(
          cleanCourseId,
          client,
        );
        if (!courseFound?.result?.length) {
          throw new NoDataError("Không tìm thấy môn học");
        }

        const roomFound = await this.classroomRepository.findById(
          cleanClassroomId,
          client,
        );
        const room = roomFound?.result?.[0];
        if (!room) {
          throw new NoDataError("Không tìm thấy phòng học");
        }

        const classroomCapacity = Number(room.capacity);
        if (maxStudents > classroomCapacity) {
          throw new ParameterValueInvalidError(
            "Sĩ số tối đa vượt quá sức chứa của phòng học",
          );
        }

        const lecFound = await this.userRepository.findLecturerById(
          cleanLecturerId,
          client,
        );
        if (!lecFound?.result?.length) {
          throw new NoDataError("Không tìm thấy giảng viên");
        }
        const canTeach = await this.classRepository.canTeachClass(
          cleanLecturerId,
          cleanCourseId,
          client,
        );
        if (!canTeach) {
          throw new ParameterValueInvalidError(
            "Giảng viên không được phân công hoặc không đủ điều kiện dạy môn học này",
          );
        }

        await this.validateScheduleAvailability(
          {
            classroomId: cleanClassroomId,
            lecturerId: cleanLecturerId,
            scheduleItems,
            excludedClass: [],
          },
          client,
        );

        const classId = await this.classRepository.create(
          {
            courseId: cleanCourseId,
            classroomId: cleanClassroomId,
            maxStudents,
          },
          client,
        );

        await this.classRepository.assignLecturer(
          { classId, lecturerId: cleanLecturerId },
          client,
        );
        await this.classRepository.syncSchedules(
          { classId, scheduleItems },
          client,
        );
        if (typeof assistantId === "string" && assistantId.trim()) {
          await this.classRepository.assignAssistant(
            { classId, assistantId: cleanAssistantId },
            client,
          );
        }

        return { id: classId };
      });
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[ClassService.createClass] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      if (error.code === "23505") {
        throw new ParameterValueInvalidError("Lớp học đã tồn tại");
      }
      if (error.code === "23503") {
        throw new ParameterValueInvalidError(
          "Môn học, phòng học hoặc giảng viên không tồn tại",
        );
      }
      if (error.code === "22P02") {
        throw new ParameterTypeInvalidError("Dữ liệu lớp học không hợp lệ");
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Lấy danh sách lớp học theo phạm vi quyền của vai trò (`ADMIN` xem tất cả; `STUDENT` xem lớp đang học hoặc làm trợ giảng;
   * `LECTURER` xem lớp mình phụ trách).
   */
  async getAllClasses({ role, actorId } = {}) {
    try {
      const found = await this.classRepository.searchAll();
      let classes = found?.result || [];

      if (role === "STUDENT") {
        if (!actorId) {
          throw new ParameterNotEnoughError(
            "Thiếu thông tin định danh sinh viên",
          );
        }
        classes = classes.filter(
          (cl) =>
            (Array.isArray(cl.students) &&
              cl.students.some((st) => st.id === actorId)) ||
            cl.assistant?.id === actorId,
        );
      } else if (role === "LECTURER") {
        if (!actorId) {
          throw new ParameterNotEnoughError(
            "Thiếu thông tin định danh giảng viên",
          );
        }
        classes = classes.filter((cl) => cl.lecturer?.id === actorId);
      }

      return classes.map((cl) => this._formatClassByRole(cl, role));
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[ClassService.getAllClasses] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Lấy thông tin chi tiết một lớp học theo `classId` và kiểm tra quyền truy cập của người dùng.
   *
   * @param {string} classId
   * @param {Object} [context={}]
   * @param {string} [context.actorId]
   * @param {string} [context.role]
   * @returns {Promise<Object>}
   * @throws {ParameterTypeInvalidError|NotAccessError|NoDataError|UnknownError}
   */
  async getClassById(classId, { actorId, role } = {}) {
    try {
      if (!classId || typeof classId !== "string" || !classId.trim()) {
        throw new ParameterTypeInvalidError("ID lớp học không hợp lệ");
      }

      const cleanId = classId.trim();

      if (role === "STUDENT") {
        const enrolled = await this.classRepository.isStudentInClass(
          cleanId,
          actorId,
        );
        if (!enrolled) {
          throw new NotAccessError("Sinh viên không thuộc lớp học");
        }
      }
      if (role === "LECTURER") {
        const assigned = await this.classRepository.isLecturerInClass(
          cleanId,
          actorId,
        );
        if (!assigned) {
          throw new NotAccessError("Giáo viên không thuộc lớp học");
        }
      }

      const found = await this.classRepository.findById(cleanId);
      const classObj = found?.result?.[0];
      if (!classObj) {
        throw new NoDataError("Không tìm thấy lớp học");
      }

      return this._formatClassByRole(classObj, role);
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[ClassService.getClassById] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Cập nhật thông tin lớp học khi lớp chưa có sinh viên đăng ký, đồng thời kiểm tra sức chứa phòng
   * và xung đột lịch của phòng học, giảng viên và trợ giảng.
   *
   * @param {string} classId
   * @param {Object} [data={}]
   * @returns {Promise<void>}
   * @throws {ParameterTypeInvalidError|ParameterValueInvalidError|NoDataError|UnknownError}
   */
  async updateClass(classId, data = {}) {
    try {
      if (!classId || typeof classId !== "string" || !classId.trim()) {
        throw new ParameterTypeInvalidError("ID lớp học không hợp lệ");
      }

      const cleanId = classId.trim();

      return await this.transactionQuery(async (client) => {
        const found = await this.classRepository.findById(cleanId, client);
        const current = found?.result?.[0];
        if (!current) {
          throw new NoDataError("Không tìm thấy lớp học");
        }

        // Chỉ cho sửa khi lớp chưa có sinh viên để tránh làm thay đổi phòng/lịch/sĩ số của sinh viên đã đăng ký.
        const currentStudentsCount = Array.isArray(current.students)
          ? current.students.length
          : 0;
        if (currentStudentsCount > 0) {
          throw new ParameterValueInvalidError(
            "Không thể cập nhật vì lớp đã có sinh viên đăng kí",
          );
        }

        const nextCourseId = data.courseId ?? current.course?.id;
        const nextClassroomId = data.classroomId ?? current.classroom?.id;
        const nextMaxStudents = data.maxStudents ?? current.maxStudents;

        if (
          typeof nextCourseId !== "string" ||
          typeof nextClassroomId !== "string" ||
          typeof nextMaxStudents !== "number"
        ) {
          throw new ParameterTypeInvalidError(
            "Kiểu dữ liệu cập nhật lớp không hợp lệ",
          );
        }

        const cleanCourseId = nextCourseId.trim();
        const cleanClassroomId = nextClassroomId.trim();

        const roomFound = await this.classroomRepository.findById(
          cleanClassroomId,
          client,
        );
        const room = roomFound?.result?.[0];
        if (!room) {
          throw new NoDataError("Không tìm thấy phòng học");
        }
        if (nextMaxStudents > Number(room.capacity)) {
          throw new ParameterValueInvalidError(
            "Sĩ số tối đa vượt quá sức chứa của phòng học",
          );
        }

        const { lecturerId, scheduleItems, assistantId } = data;
        const cleanLecturerId =
          typeof lecturerId === "string" && lecturerId.trim()
            ? lecturerId.trim()
            : current.lecturer?.id;
        const cleanAssistantId =
          typeof assistantId === "string" && assistantId.trim()
            ? assistantId.trim()
            : current.assistant?.id;

        const mappedCurrentSchedules = (current.schedules || []).map(
          (item) => ({
            scheduleId: item.startSchedule?.id,
            periodsCount: item.periodsCount,
          }),
        );
        const effectiveSchedules = Array.isArray(scheduleItems)
          ? scheduleItems
          : mappedCurrentSchedules;

        const excludedClass = [current.id];
        await this.validateScheduleAvailability(
          {
            classroomId: cleanClassroomId,
            lecturerId: cleanLecturerId,
            scheduleItems: effectiveSchedules,
            excludedClass,
          },
          client,
        );

        if (cleanAssistantId) {
          for (const item of effectiveSchedules) {
            if (
              await this.classRepository.isStudentScheduleConflicts(
                cleanAssistantId,
                {
                  scheduleId: item.scheduleId,
                  periodsCount: item.periodsCount ?? 1,
                  excludedClass,
                },
                client,
              )
            ) {
              throw new ParameterValueInvalidError(
                "Trợ giảng đã bị trùng lịch học ở lớp khác",
              );
            }
          }
        }

        await this.classRepository.update(
          cleanId,
          {
            courseId: cleanCourseId,
            classroomId: cleanClassroomId,
            maxStudents: nextMaxStudents,
          },
          client,
        );

        if (typeof lecturerId === "string" && lecturerId.trim()) {
          await this.classRepository.assignLecturer(
            { classId: cleanId, lecturerId: cleanLecturerId },
            client,
          );
        }
        if (typeof assistantId === "string" && assistantId.trim()) {
          await this.classRepository.assignAssistant(
            { classId: cleanId, assistantId: cleanAssistantId },
            client,
          );
        }
        if (Array.isArray(scheduleItems)) {
          await this.classRepository.syncSchedules(
            { classId: cleanId, scheduleItems },
            client,
          );
        }
      });
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[ClassService.updateClass] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      if (error.code === "23503") {
        throw new ParameterValueInvalidError("Dữ liệu tham chiếu không hợp lệ");
      }
      if (error.code === "22P02") {
        throw new ParameterTypeInvalidError("Dữ liệu cập nhật không hợp lệ");
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Xóa danh sách lớp học theo `ids` sau khi đảm bảo không có lớp nào còn sinh viên.
   *
   * @param {Array<string>} ids
   * @returns {Promise<void>}
   * @throws {ParameterTypeInvalidError|ParameterValueInvalidError|NoDataError|UnknownError}
   */
  async deleteClasses(ids) {
    try {
      if (!Array.isArray(ids) || ids.length === 0) {
        throw new ParameterTypeInvalidError("Danh sách ID lớp không hợp lệ");
      }

      await this.transactionQuery(async (client) => {
        const busyClassIds = [];

        for (const id of ids) {
          const found = await this.classRepository.findById(id, client);
          const classObj = found?.result?.[0];
          if (!classObj) {
            throw new NoDataError(`Không tìm thấy lớp học với ID: ${id}`);
          }

          if (
            Array.isArray(classObj.students) &&
            classObj.students.length > 0
          ) {
            busyClassIds.push(id);
          }
        }

        if (busyClassIds.length > 0) {
          throw new ParameterValueInvalidError(
            `Không thể xóa lớp [${busyClassIds.join(", ")}] vì vẫn còn sinh viên`,
          );
        }

        await this.classRepository.delete(ids, client);
      });
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[ClassService.deleteClasses] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      if (error.code === "23503") {
        throw new ParameterValueInvalidError(
          "Không thể xóa lớp học đang có dữ liệu liên quan",
        );
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Thêm sinh viên vào lớp học sau khi kiểm tra tồn tại lớp, trùng đăng ký, sĩ số tối đa
   * và xung đột lịch học của sinh viên.
   *
   * @param {Object} params
   * @param {string} params.classId
   * @param {string} params.studentId
   * @returns {Promise<void>}
   * @throws {ParameterNotEnoughError|ParameterTypeInvalidError|ParameterValueInvalidError|NoDataError|UnknownError}
   */
  async addStudentToClass({ classId, studentId }) {
    try {
      if (!classId || !studentId) {
        throw new ParameterNotEnoughError("Thiếu classId hoặc studentId");
      }
      if (typeof studentId !== "string") {
        throw new ParameterTypeInvalidError(
          "Kiểu dữ liệu của studentId không hợp lệ",
        );
      }
      const cleanStudentId = studentId.trim();

      await this.transactionQuery(async (client) => {
        const stuFound = await this.userRepository.findStudentById(
          cleanStudentId,
          client,
        );
        const stuObj = stuFound?.result?.[0];
        if (!stuObj) {
          throw new NoDataError("Không tìm thấy sinh viên");
        }
        const claFound = await this.classRepository.findById(classId, client);
        const classObj = claFound?.result?.[0];
        if (!classObj) {
          throw new NoDataError("Không tìm thấy lớp học");
        }

        const alreadyEnrolled = await this.classRepository.isStudentInClass(
          classId,
          cleanStudentId,
          client,
        );
        if (alreadyEnrolled) {
          throw new ParameterValueInvalidError("Sinh viên đã có trong lớp");
        }

        const currentCount = Array.isArray(classObj.students)
          ? classObj.students.length
          : 0;
        const maxStudents = Number(
          classObj.maxStudents ?? classObj.max_students,
        );
        if (currentCount >= maxStudents) {
          throw new ParameterValueInvalidError("Lớp học đã đạt sĩ số tối đa");
        }

        const courseId = classObj.course.id;
        // Kiểm tra môn học có thuộc ngành của sinh viên không
        const isEligibleCourse = await this.classRepository.canStudyClass(
          cleanStudentId,
          courseId,
          client,
        );
        if (!isEligibleCourse) {
          throw new ParameterValueInvalidError(
            "Sinh viên không thuộc đối tượng hoặc chưa đủ điều kiện học môn này",
          );
        }
        // Kiểm tra sinh viên đã đăng ký lớp khác của cùng môn học này chưa
        const alreadyRegisteredCourse =
          await this.classRepository.isStudentEnrolledInCourse(
            cleanStudentId,
            courseId,
            client,
          );
        if (alreadyRegisteredCourse) {
          throw new ParameterValueInvalidError(
            "Sinh viên đã đăng ký một lớp khác của môn học này",
          );
        }

        const scheduleItems = classObj.schedules || [];
        for (const scheduleItem of scheduleItems) {
          const { startSchedule, periodsCount } = scheduleItem;
          if (
            await this.classRepository.isStudentScheduleConflicts(
              cleanStudentId,
              {
                scheduleId: startSchedule.id,
                periodsCount,
                excludedClass: [classId],
              },
              client,
            )
          ) {
            throw new ParameterValueInvalidError(
              "Sinh viên đã bị trùng lịch học ở lớp khác",
            );
          }
        }

        await this.classRepository.addStudent(
          { classId, studentId: cleanStudentId },
          client,
        );
      });
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error("[ClassService.addStudentToClass] Error:", error);
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error.message);
    }
  }

  async removeStudentFromClass({ classId, studentId }) {
    await this.classRepository.removeStudent(classId, studentId);
  }

  async assignAssistant({ classId, assistantId }) {
    await this.classRepository.assignAssistant({
      classId,
      assistantId: assistantId.trim(),
    });
  }
}

module.exports = ClassService;
