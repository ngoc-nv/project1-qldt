import { httpClient } from "../../../core/api/httpClient";
import { ENDPOINTS } from "../../../core/api/endpoints";

export const assignmentsApi = {
  // Lấy danh sách bài tập theo lớp
  getByClass: (classId) =>
    httpClient.get(ENDPOINTS.ASSIGNMENTS.GET_BY_CLASS, {
      paramIds: { classId },
    }),

  // Lấy chi tiết bài tập theo mã
  getById: (id) =>
    httpClient.get(ENDPOINTS.ASSIGNMENTS.GET_BY_ID, { paramIds: { id } }),

  // Tạo bài tập
  create: (payload) => httpClient.post(ENDPOINTS.ASSIGNMENTS.CREATE, payload),

  // Cập nhật bài tập
  update: (id, payload) =>
    httpClient.patch(ENDPOINTS.ASSIGNMENTS.UPDATE, payload, {
      paramIds: { id },
    }),

  // Xóa nhiều bài tập
  deleteBulk: (payload) =>
    httpClient.delete(ENDPOINTS.ASSIGNMENTS.DELETE_BULK, payload),

  // Nộp bài tập
  submit: (id, payload) =>
    httpClient.post(ENDPOINTS.ASSIGNMENTS.SUBMIT, payload, {
      paramIds: { id },
    }),

  // Xem danh sách bài nộp
  getSubmissions: (id) =>
    httpClient.get(ENDPOINTS.ASSIGNMENTS.GET_SUBMISSIONS, {
      paramIds: { id },
    }),

  // Chấm điểm bài nộp của sinh viên
  gradeSubmission: (id, studentId, payload) =>
    httpClient.patch(ENDPOINTS.ASSIGNMENTS.GRADE_SUBMISSION, payload, {
      paramIds: { id, studentId },
    }),
};
