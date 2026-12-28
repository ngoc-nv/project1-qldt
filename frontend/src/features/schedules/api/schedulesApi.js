import { httpClient } from "../../../core/api/httpClient";
import { ENDPOINTS } from "../../../core/api/endpoints";

export const schedulesApi = {
  // Lưu cấu hình lịch học
  setConfig: (payload) =>
    httpClient.post(ENDPOINTS.SCHEDULES.SET_CONFIG, payload),

  // Lấy cấu hình lịch học hiện tại
  getConfig: () => httpClient.get(ENDPOINTS.SCHEDULES.GET_CONFIG),

  // Lấy danh sách lịch học / khung tiết
  getSchedules: () => httpClient.get(ENDPOINTS.SCHEDULES.GET_SCHEDULES),
};
