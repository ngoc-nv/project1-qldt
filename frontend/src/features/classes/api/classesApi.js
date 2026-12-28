import { httpClient } from "../../../core/api/httpClient";
import { ENDPOINTS } from "../../../core/api/endpoints";

export const classesApi = {
  // Tạo lớp học
  create: (payload) => httpClient.post(ENDPOINTS.CLASSES.CREATE, payload),

  // Xem danh sách lớp học
  getAll: () => httpClient.get(ENDPOINTS.CLASSES.GET_ALL),

  // Xem chi tiết lớp học
  getById: (id) =>
    httpClient.get(ENDPOINTS.CLASSES.GET_BY_ID, { paramIds: { id } }),

  // Cập nhật lớp học
  update: (id, payload) =>
    httpClient.patch(ENDPOINTS.CLASSES.UPDATE, payload, {
      paramIds: { id },
    }),

  // Xóa nhiều lớp học
  deleteBulk: (payload) =>
    httpClient.delete(ENDPOINTS.CLASSES.DELETE_BULK, payload),

  // Thêm sinh viên vào lớp
  addStudent: (id, payload) =>
    httpClient.post(ENDPOINTS.CLASSES.ADD_STUDENT, payload, {
      paramIds: { id },
    }),

  // Xóa sinh viên khỏi lớp
  removeStudent: (id, studentId) =>
    httpClient.delete(ENDPOINTS.CLASSES.REMOVE_STUDENT, null, {
      paramIds: { id: id, studentId: studentId },
    }),

  // Phân công trợ giảng
  assignAssistant: (id, payload) =>
    httpClient.put(ENDPOINTS.CLASSES.ASSIGN_ASSISTANT, payload, {
      paramIds: { id },
    }),

  // Xóa nhiều nhân sự/trợ giảng khỏi lớp
  removeStaffBulk: (payload) =>
    httpClient.delete(ENDPOINTS.CLASSES.REMOVE_STAFF_BULK, payload),
};
