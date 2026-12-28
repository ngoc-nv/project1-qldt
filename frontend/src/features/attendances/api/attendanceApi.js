import { httpClient } from "../../../core/api/httpClient";
import { ENDPOINTS } from "../../../core/api/endpoints";

export const attendanceApi = {
  // Lấy danh sách phiên điểm danh theo lớp
  getSessionsByClass: (classId, queryParams) =>
    httpClient.get(ENDPOINTS.ATTENDANCES.GET_SESSIONS_BY_CLASS, {
      paramIds: { classId },
      queryParams,
    }),

  // Tạo phiên điểm danh
  createSession: (classId, payload) =>
    httpClient.post(ENDPOINTS.ATTENDANCES.CREATE_SESSION, payload, {
      paramIds: { classId },
    }),

  // Xóa nhiều phiên điểm danh
  deleteSessionsBulk: (payload) =>
    httpClient.delete(ENDPOINTS.ATTENDANCES.DELETE_SESSIONS_BULK, payload),

  // Xem chi tiết điểm danh theo phiên
  getSessionDetails: (classId, sessionId) =>
    httpClient.get(ENDPOINTS.ATTENDANCES.GET_SESSION_DETAILS, {
      paramIds: { classId, sessionId },
    }),

  // Ghi nhận / cập nhật điểm danh theo phiên
  recordAttendance: (classId, sessionId, payload) =>
    httpClient.put(ENDPOINTS.ATTENDANCES.RECORD_ATTENDANCE, payload, {
      paramIds: { classId, sessionId },
    }),

  // Lịch sử điểm danh của bản thân trong lớp
  getMyHistory: (classId) =>
    httpClient.get(ENDPOINTS.ATTENDANCES.MY_HISTORY, {
      paramIds: { classId },
    }),
};
