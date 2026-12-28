import { httpClient } from "../../../core/api/httpClient";
import { ENDPOINTS } from "../../../core/api/endpoints";

export const communicationApi = {
  // Tạo thông báo nội bộ
  createNotification: (payload) =>
    httpClient.post(ENDPOINTS.COMMUNICATIONS.CREATE_NOTIFICATION, payload),

  // Lấy danh sách thông báo
  getSentNotifications: () =>
    httpClient.get(ENDPOINTS.COMMUNICATIONS.GET_SENT_NOTIFICATIONS),

  getReceivedNotifications: () =>
    httpClient.get(ENDPOINTS.COMMUNICATIONS.GET_RECEIVED_NOTIFICATIONS),

  // Cập nhật thông báo
  updateNotification: (id, payload) =>
    httpClient.patch(ENDPOINTS.COMMUNICATIONS.UPDATE_NOTIFICATION, payload, {
      paramIds: { id },
    }),

  // Cập nhật trạng thái đọc/xử lý thông báo
  updateNotificationStatus: (id, payload) =>
    httpClient.patch(
      ENDPOINTS.COMMUNICATIONS.UPDATE_NOTIFICATION_STATUS,
      payload,
      { paramIds: { id } },
    ),

  // Xóa nhiều thông báo
  deleteNotificationsBulk: (payload) =>
    httpClient.delete(
      ENDPOINTS.COMMUNICATIONS.DELETE_NOTIFICATIONS_BULK,
      payload,
    ),

  // Gửi đơn xin nghỉ
  createAbsenceRequest: (payload) =>
    httpClient.post(ENDPOINTS.COMMUNICATIONS.CREATE_ABSENCE_REQUEST, payload),

  // Lấy danh sách đơn xin nghỉ
  getAbsenceRequests: (queryParams) =>
    httpClient.get(ENDPOINTS.COMMUNICATIONS.GET_ABSENCE_REQUESTS, {
      queryParams,
    }),

  // Phản hồi đơn xin nghỉ
  respondAbsence: (id, payload) =>
    httpClient.patch(ENDPOINTS.COMMUNICATIONS.RESPOND_ABSENCE, payload, {
      paramIds: { id },
    }),
};
