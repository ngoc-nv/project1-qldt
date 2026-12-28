import { httpClient } from "../../../core/api/httpClient";
import { ENDPOINTS } from "../../../core/api/endpoints";

export const majorsApi = {
  // Lấy danh sách tất cả chuyên ngành
  getAll: () => httpClient.get(ENDPOINTS.MAJORS.GET_ALL),

  // Tìm kiếm chuyên ngành theo mã hoặc tên
  search: ({ id, name } = {}) =>
    httpClient.get(ENDPOINTS.MAJORS.GET_BY_OPTIONS, {
      queryParams: { id, name },
    }),

  // Tạo chuyên ngành mới
  create: (payload) => httpClient.post(ENDPOINTS.MAJORS.CREATE, payload),

  // Cập nhật chuyên ngành theo id
  update: (id, payload) =>
    httpClient.patch(ENDPOINTS.MAJORS.UPDATE, payload, {
      paramIds: { id },
    }),

  // Xóa nhiều chuyên ngành theo danh sách
  deleteBulk: (payload) =>
    httpClient.delete(ENDPOINTS.MAJORS.DELETE_BULK, payload),
};
