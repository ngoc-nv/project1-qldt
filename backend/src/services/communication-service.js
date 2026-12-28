const defaultCommunicationRepository = require("../repositories/communication-repo");
const defaultClassRepository = require("../repositories/class-repo");
const defaultAccountRepository = require("../repositories/auth/account-repo");
const {
  transactionQuery: defaultTransactionQuery,
} = require("../config/db-config");
const defaultConfig = require("../config/env-config");
const { Notification } = require("../models/communication-model");
const CustomError = require("../errors/base-error");
const ParameterNotEnoughError = require("../errors/parameter-not-enough-error");
const ParameterValueInvalidError = require("../errors/parameter-value-invalid-error");
const ParameterTypeInvalidError = require("../errors/parameter-type-invalid-error");
const NoDataError = require("../errors/no-data-error");
const NotAccessError = require("../errors/not-access-error");
const UnknownError = require("../errors/unknown-error");

const VALID_RECEIVER_STATUSES = ["READ", "UNREAD"];

const VALID_DECISIONS = ["APPROVED", "REJECTED"];

/**
 * Xử lý nghiệp vụ thông báo hệ thống/lớp học và đơn xin nghỉ phép của sinh viên.
 */
class CommunicationService {
  constructor({
    communicationRepository = defaultCommunicationRepository,
    classRepository = defaultClassRepository,
    accountRepository = defaultAccountRepository,
    transactionQuery = defaultTransactionQuery,
    config = defaultConfig,
  } = {}) {
    this.communicationRepository = communicationRepository;
    this.classRepository = classRepository;
    this.accountRepository = accountRepository;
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
   * Tạo thông báo và phân phối tới danh sách tài khoản người nhận theo phân quyền của `ADMIN` hoặc `LECTURER`.
   * - ADMIN: phát thông báo cho danh sách sinh viên và giảng viên tự chọn hoặc cho toàn bộ sinh viên và giảng viên
   * - LECTURER: phát thông báo cho toàn bộ sinh viên trong lớp hoặc danh sách sinh viên tự chọn trong lớp
   */
  async createNotification({
    title,
    content = null,
    filePath = null,
    classId = null,
    receiverIds = [],
    actorId,
    role,
  }) {
    try {
      if (!title || typeof title !== "string" || !title.trim()) {
        throw new ParameterNotEnoughError("Thiếu tiêu đề thông báo");
      }

      const cleanContent =
        typeof content === "string" && content.trim() ? content.trim() : null;
      const cleanFilePath =
        typeof filePath === "string" && filePath.trim()
          ? filePath.trim()
          : null;

      if (!cleanContent && !cleanFilePath) {
        throw new ParameterNotEnoughError(
          "Thông báo phải có nội dung hoặc tệp đính kèm",
        );
      }

      const normalizedRole = this.normalizeRole(role);
      if (!["ADMIN", "LECTURER"].includes(normalizedRole)) {
        throw new NotAccessError("Vai trò không có quyền gửi thông báo");
      }

      if (!actorId || typeof actorId !== "string" || !actorId.trim()) {
        throw new ParameterNotEnoughError("Thiếu thông tin người gửi");
      }

      const cleanActorId = actorId.trim();
      const rawReceivers = Array.isArray(receiverIds)
        ? [
            ...new Set(
              receiverIds
                .filter((id) => typeof id === "string" && id.trim())
                .map((id) => id.trim()),
            ),
          ]
        : [];

      return await this.transactionQuery(async (client) => {
        let targetAccountIds = [];

        if (normalizedRole === "ADMIN") {
          const candidateIds =
            rawReceivers.length === 0
              ? (await this.accountRepository.getAll(client)).map(
                  (acc) => acc.id,
                )
              : rawReceivers;

          const resolves =
            await this.accountRepository.resolveStudentOrLecturerAccountIds(
              candidateIds,
              client,
            );
          targetAccountIds = [...new Set(resolves.map((acc) => acc.id))];

          if (rawReceivers.length > 0 && targetAccountIds.length === 0) {
            throw new ParameterValueInvalidError(
              "Danh sách người nhận không chứa tài khoản sinh viên hoặc giảng viên hợp lệ",
            );
          }
        } else {
          if (!classId && rawReceivers.length === 0) {
            throw new ParameterNotEnoughError(
              "Giảng viên cần cung cấp classId hoặc danh sách receiverIds",
            );
          }

          if (rawReceivers.length > 0) {
            const checks = await Promise.all(
              rawReceivers.map((studentId) =>
                this.classRepository.isStudentInManage(
                  { lecturerId: cleanActorId, studentId },
                  client,
                ),
              ),
            );

            console.log(checks);
            if (checks.some((inManage) => !inManage)) {
              throw new NotAccessError(
                "Giảng viên chỉ được gửi thông báo cho sinh viên thuộc lớp mình quản lí",
              );
            }
            targetAccountIds = rawReceivers;
          }

          if (classId) {
            const classFound = await this.classRepository.findById(
              classId,
              client,
            );
            if (!classFound?.result) {
              throw new NoDataError("Không tìm thấy lớp học");
            }

            const assigned = await this.classRepository.isLecturerInClass(
              classId,
              cleanActorId,
              client,
            );
            if (!assigned) {
              throw new NotAccessError(
                "Giảng viên không phụ trách lớp học này",
              );
            }

            const resolvedStudents =
              await this.classRepository.findStudentAccountIdsByClassId(
                classId,
                client,
              );
            const resolvedIds = resolvedStudents.map((stu) => stu.id);

            targetAccountIds.push(...resolvedIds);
          }
        }

        targetAccountIds = [...new Set(targetAccountIds)];

        if (targetAccountIds.length === 0) {
          throw new ParameterValueInvalidError(
            "Không tìm thấy tài khoản người nhận hợp lệ",
          );
        }

        const createdRow =
          await this.communicationRepository.createNotification(
            {
              title: title.trim(),
              filePath: cleanFilePath,
              content: cleanContent,
              actorId: cleanActorId,
            },
            client,
          );

        await Promise.all(
          targetAccountIds.map((receiverId) =>
            this.communicationRepository.addReceiver(
              {
                notificationId: createdRow.id,
                receiverId,
                status: "UNREAD",
              },
              client,
            ),
          ),
        );
      });
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error(
          "[CommunicationService.createNotification] Error:",
          error,
        );
      }
      if (error instanceof CustomError) {
        throw error;
      }
      if (error?.code === "23514") {
        throw new ParameterValueInvalidError(
          "Thông báo phải có nội dung hoặc tệp đính kèm",
        );
      }
      if (error?.code === "23503") {
        throw new ParameterValueInvalidError(
          "Người gửi hoặc tài khoản người nhận không tồn tại",
        );
      }
      throw new UnknownError(error?.message ?? "Lỗi không xác định");
    }
  }

  /**
   * Lấy danh sách thông báo đã tạo (`ADMIN` xem tất cả; `LECTURER` chỉ xem thông báo do mình tạo ra).
   */
  async getSentNotifications({ actorId, role }) {
    try {
      const normalizedRole = this.normalizeRole(role);
      if (!["ADMIN", "LECTURER"].includes(normalizedRole)) {
        throw new NotAccessError("Vai trò không có quyền xem thông báo đã gửi");
      }

      const found = await this.communicationRepository.findAllNotifications();

      if (normalizedRole === "LECTURER") {
        return (found?.result || []).filter(
          (item) => item.actor?.id === actorId,
        );
      }

      return found?.result || [];
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error(
          "[CommunicationService.getSentNotifications] Error:",
          error,
        );
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error?.message ?? "Lỗi không xác định");
    }
  }

  /**
   * Lấy danh sách thông báo gửi tới người dùng hiện tại (hộp thư đến).
   */
  async getReceivedNotifications({ actorId, role, status }) {
    try {
      const normalizedRole = this.normalizeRole(role);
      if (
        normalizedRole &&
        !["ADMIN", "LECTURER", "STUDENT"].includes(normalizedRole)
      ) {
        throw new NotAccessError(
          "Vai trò không có quyền xem thông báo đã nhận",
        );
      }

      const cleanActorId = typeof actorId === "string" ? actorId.trim() : "";
      if (!cleanActorId) {
        throw new ParameterNotEnoughError("Thiếu thông tin người dùng");
      }

      const found =
        await this.communicationRepository.findNotificationsByReceiverId(
          cleanActorId,
        );
      let items = found?.result || [];

      if (typeof status === "string" && status.trim()) {
        const normalizedStatus = status.trim().toUpperCase();
        if (!VALID_RECEIVER_STATUSES.includes(normalizedStatus)) {
          throw new ParameterValueInvalidError(
            "Trạng thái thông báo không hợp lệ (READ | UNREAD)",
          );
        }
        items = items.filter((item) => item.status === normalizedStatus);
      }

      return items;
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error(
          "[CommunicationService.getReceivedNotifications] Error:",
          error,
        );
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error?.message ?? "Lỗi không xác định");
    }
  }

  async updateNotification(
    notificationId,
    { title, content, filePath, actorId, role },
  ) {
    try {
      const found =
        await this.communicationRepository.findNotificationById(notificationId);
      const noti = found?.result?.[0];

      if (!noti) {
        throw new ParameterTypeInvalidError(
          "Thông báo cần cập nhật không tồn tại",
        );
      }
      if (noti.actor.id !== actorId) {
        throw new NotAccessError(
          "Chỉ được cập nhật thông báo do bản thân tạo ra",
        );
      }

      const cleanTitle =
        typeof title === "string" && title.trim() ? title.trim() : noti.title;
      const cleanContent =
        typeof content === "string" && content.trim()
          ? content.trim()
          : noti.content;
      const cleanFilePath =
        typeof filePath === "string" && filePath.trim()
          ? filePath.trim()
          : noti.filePath;

      await this.communicationRepository.updateNotifications(notificationId, {
        title: cleanTitle,
        content: cleanContent,
        filePath: cleanFilePath,
      });
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error(
          "[CommunicationService.updateNotifications] Error:",
          error,
        );
      }
      if (error instanceof CustomError) {
        throw error;
      }
      throw new UnknownError(error?.message ?? "Lỗi không xác định");
    }
  }

  async deleteNotifications(ids, { actorId, role }) {
    try {
      if (!Array.isArray(ids) || ids.length === 0) {
        throw new ParameterTypeInvalidError(
          "Danh sách ID thông báo không hợp lệ",
        );
      }
      for (const id of ids) {
        const found =
          await this.communicationRepository.findNotificationById(id);
        if (!found) {
          throw new ParameterTypeInvalidError(`Thông báo ${id} không tồn tại`);
        }
        const noti = found.result[0];
        if (noti.actor.id !== actorId) {
          throw new NotAccessError("Chỉ được xóa thông báo do bản thân tạo ra");
        }
      }
      await this.communicationRepository.deleteNotifications(ids);
    } catch (error) {
      if (this.config.app.env === "dev") {
        console.error(
          "[CommunicationService.deleteNotifications] Error:",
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
   * Cập nhật trạng thái đọc (`READ` hoặc `UNREAD`) của thông báo đối với người nhận.
   */
  async updateNotificationStatus({
    notificationId,
    receiverId,
    status,
    actorId,
    role,
  }) {
    try {
      const resolvedNotificationId = Number(notificationId);
      if (
        !Number.isInteger(resolvedNotificationId) ||
        resolvedNotificationId <= 0
      ) {
        throw new ParameterTypeInvalidError("ID thông báo không hợp lệ");
      }

      const normalizedStatus =
        typeof status === "string" ? status.toUpperCase() : "";
      if (!VALID_RECEIVER_STATUSES.includes(normalizedStatus)) {
        throw new ParameterValueInvalidError(
          "Trạng thái thông báo không hợp lệ (READ | UNREAD)",
        );
      }

      const normalizedRole = this.normalizeRole(role);
      // ADMIN có thể cập nhật trạng thái đọc thay cho một `receiverId` chỉ định; người dùng thường chỉ cập nhật của chính mình.
      const targetReceiverId =
        normalizedRole === "ADMIN" && receiverId ? receiverId : actorId;

      if (!targetReceiverId || typeof targetReceiverId !== "string") {
        throw new ParameterNotEnoughError("Thiếu thông tin người nhận");
      }

      await this.communicationRepository.updateReceiverStatus(
        resolvedNotificationId,
        targetReceiverId.trim(),
        normalizedStatus,
      );
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error(
          "[CommunicationService.updateNotificationStatus] Error:",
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
   * Sinh viên gửi đơn xin nghỉ phép cho một lớp học mà mình đang tham gia.
   */
  async createAbsenceRequest({ classId, reason, studentId, role, actorId }) {
    try {
      const normalizedRole = this.normalizeRole(role);
      if (normalizedRole && normalizedRole !== "STUDENT") {
        throw new NotAccessError("Chỉ sinh viên mới có thể gửi đơn xin nghỉ");
      }

      if (!studentId || typeof studentId !== "string" || !studentId.trim()) {
        throw new ParameterNotEnoughError("Thiếu thông tin sinh viên");
      }
      if (!classId) {
        throw new ParameterNotEnoughError("Thiếu classId");
      }
      if (!reason || typeof reason !== "string" || !reason.trim()) {
        throw new ParameterNotEnoughError("Thiếu lý do xin nghỉ");
      }

      if (studentId !== actorId) {
        throw new NotAccessError("Không được xin nghỉ hộ người khác");
      }

      const cleanStudentId = studentId.trim();

      return await this.transactionQuery(async (client) => {
        const classFound = await this.classRepository.findById(classId, client);
        if (!classFound.result) {
          throw new NoDataError("Không tìm thấy lớp học");
        }

        const enrolled = await this.classRepository.isStudentInClass(
          classId,
          cleanStudentId,
          client,
        );
        if (!enrolled) {
          throw new NotAccessError("Sinh viên không thuộc lớp học này");
        }
        await this.communicationRepository.createAbsenceRequest(
          {
            studentId: cleanStudentId,
            classId,
            reason: reason.trim(),
          },
          client,
        );
      });
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error(
          "[CommunicationService.createAbsenceRequest] Error:",
          error,
        );
      }
      if (error instanceof CustomError) {
        throw error;
      }
      if (error.code === "23503") {
        throw new ParameterValueInvalidError(
          "Lớp học hoặc sinh viên không tồn tại",
        );
      }
      throw new UnknownError(error.message);
    }
  }

  /**
   * Lấy danh sách đơn xin nghỉ phép có lọc theo lớp (`classId`) và phạm vi quyền của người xem.
   */
  async getAbsenceRequests({ classId, actorId, role }) {
    try {
      const normalizedRole = this.normalizeRole(role);
      const found = await this.communicationRepository.findAllAbsenceRequests();
      let items = found.result || [];

      items = items.filter((item) => item.class?.id == classId);

      if (normalizedRole === "STUDENT") {
        items = items.filter((item) => item.student?.id === actorId);
      } else if (normalizedRole === "LECTURER") {
        const filtered = [];
        for (const item of items) {
          const reqClassId = item.class?.id;
          if (
            reqClassId &&
            (await this.classRepository.isLecturerInClass(reqClassId, actorId))
          ) {
            filtered.push(item);
          }
        }
        items = filtered;
      }
      return items;
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error(
          "[CommunicationService.getAbsenceRequests] Error:",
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
   * Giảng viên phê duyệt (`APPROVED`) hoặc từ chối (`REJECTED`) đơn xin nghỉ phép đang ở trạng thái `PENDING`.
   */
  async respondAbsenceRequest({
    requestId,
    status,
    lecturerId,
    actorId,
    role,
  }) {
    try {
      const resolvedRequestId = Number(requestId);
      if (!Number.isInteger(resolvedRequestId) || resolvedRequestId <= 0) {
        throw new ParameterTypeInvalidError("ID đơn xin nghỉ không hợp lệ");
      }

      const normalizedStatus =
        typeof status === "string" ? status.toUpperCase() : "";
      if (!VALID_DECISIONS.includes(normalizedStatus)) {
        throw new ParameterValueInvalidError(
          "Trạng thái phản hồi phải là APPROVED hoặc REJECTED",
        );
      }

      if (!lecturerId || typeof lecturerId !== "string" || !lecturerId.trim()) {
        throw new ParameterNotEnoughError("Chưa có thông tin người duyệt");
      }

      const normalizedRole = this.normalizeRole(role);
      if (!["LECTURER"].includes(normalizedRole)) {
        throw new NotAccessError("Vai trò không có quyền duyệt đơn xin nghỉ");
      }
      if (normalizedRole === "LECTURER" && lecturerId !== actorId) {
        throw new NotAccessError("Không được duyệt hộ");
      }
      const resolvedApproverId = lecturerId.trim();

      return await this.transactionQuery(async (client) => {
        const found = await this.communicationRepository.findAbsenceRequestById(
          resolvedRequestId,
          client,
        );
        const requestObj = found.result?.[0];
        if (!requestObj) {
          throw new NoDataError("Không tìm thấy đơn xin nghỉ");
        }

        // Chỉ cho phép phản hồi đơn đang chờ duyệt để giữ tính nhất quán trạng thái.
        if (requestObj.status !== "PENDING") {
          throw new ParameterValueInvalidError(
            "Đơn xin nghỉ đã được xử lý trước đó",
          );
        }

        const classId = String(requestObj.class?.id ?? "");
        if (normalizedRole === "LECTURER") {
          const assigned = await this.classRepository.isLecturerInClass(
            classId,
            resolvedApproverId,
            client,
          );
          if (!assigned) {
            throw new NotAccessError(
              "Giảng viên không phụ trách lớp học của đơn này",
            );
          }
        }

        await this.communicationRepository.respondAbsenceRequest(
          resolvedRequestId,
          { approverId: resolvedApproverId, status: normalizedStatus },
          client,
        );
      });
    } catch (error) {
      if (this.config?.app?.env === "dev") {
        console.error(
          "[CommunicationService.respondAbsenceRequest] Error:",
          error,
        );
      }
      if (error instanceof CustomError) {
        throw error;
      }
      if (error.code === "23503") {
        throw new ParameterValueInvalidError(
          "Người duyệt không tồn tại trong bảng giảng viên",
        );
      }
      throw new UnknownError(error.message);
    }
  }
}

module.exports = CommunicationService;
