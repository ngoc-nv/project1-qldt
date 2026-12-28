import { httpClient } from "../../../core/api/httpClient";
import { ENDPOINTS } from "../../../core/api/endpoints";

export const classroomsApi = {
  // Lấy danh sách tất cả phòng học
  getAll: () => httpClient.get(ENDPOINTS.CLASSROOMS.GET_ALL),

  // Tìm kiếm phòng học theo mã hoặc sức chứa tối thiểu
  search: ({ id, minCapacity } = {}) =>
    httpClient.get(ENDPOINTS.CLASSROOMS.GET_BY_OPTIONS, {
      queryParams: { id, minCapacity },
    }),

  // Tạo phòng mới
  create: (payload) => httpClient.post(ENDPOINTS.CLASSROOMS.CREATE, payload),

  // Cập nhật phòng theo id
  update: (id, payload) =>
    httpClient.patch(ENDPOINTS.CLASSROOMS.UPDATE, payload, {
      paramIds: { id },
    }),

  // Xóa nhiều phòng theo danh sách
  deleteBulk: (payload) =>
    httpClient.delete(ENDPOINTS.CLASSROOMS.DELETE_BULK, payload),
};
