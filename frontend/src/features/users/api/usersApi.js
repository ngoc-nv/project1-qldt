import { httpClient } from "../../../core/api/httpClient";
import { ENDPOINTS } from "../../../core/api/endpoints";

export const usersApi = {
  // Hồ sơ cá nhân (STUDENT & LECTURER)
  getMe: () => httpClient.get(ENDPOINTS.USERS.ME),

  getClassmates: (classId) =>
    httpClient.get(ENDPOINTS.USERS.ME_CLASSMATES, {
      paramIds: { classId },
    }),

  getMyLecturers: (classId) =>
    httpClient.get(ENDPOINTS.USERS.ME_LECTURERS, {
      paramIds: { classId },
    }),

  getStudentsByClass: (classId) =>
    httpClient.get(ENDPOINTS.USERS.ME_STUDENTS, {
      paramIds: { classId },
    }),
  getStudentsByTeacher: () => httpClient.get(ENDPOINTS.USERS.ME_STUDENTS),

  // ADMIN: xem & tìm kiếm sinh viên / giảng viên
  getStudents: () => httpClient.get(ENDPOINTS.USERS.GET_STUDENTS),

  searchStudents: ({ id, name } = {}) =>
    httpClient.get(ENDPOINTS.USERS.SEARCH_STUDENTS, {
      queryParams: { id, name },
    }),

  getLecturers: () => httpClient.get(ENDPOINTS.USERS.GET_LECTURERS),

  searchLecturers: ({ id, name } = {}) =>
    httpClient.get(ENDPOINTS.USERS.SEARCH_LECTURERS, {
      queryParams: { id, name },
    }),

  // ADMIN: cập nhật thông tin user theo :id (trừ id & personal_info)
  update: (id, payload) =>
    httpClient.patch(ENDPOINTS.USERS.UPDATE, payload, {
      paramIds: { id },
    }),
};
