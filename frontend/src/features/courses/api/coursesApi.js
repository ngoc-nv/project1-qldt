import { httpClient } from "../../../core/api/httpClient";
import { ENDPOINTS } from "../../../core/api/endpoints";

export const coursesApi = {
  getAll: () => httpClient.get(ENDPOINTS.COURSES.GET_ALL),

  search: ({ id, name } = {}) =>
    httpClient.get(ENDPOINTS.COURSES.GET_BY_OPTIONS, {
      queryParams: { id, name },
    }),

  create: (payload) => httpClient.post(ENDPOINTS.COURSES.CREATE, payload),

  update: (id, payload) =>
    httpClient.patch(ENDPOINTS.COURSES.UPDATE, payload, {
      paramIds: { id },
    }),

  deleteBulk: (payload) =>
    httpClient.delete(ENDPOINTS.COURSES.DELETE_BULK, payload),

  getMaterials: (courseId) =>
    httpClient.get(ENDPOINTS.COURSES.GET_MATERIALS, {
      paramIds: { courseId },
    }),

  addMaterial: (courseId, payload) =>
    httpClient.post(ENDPOINTS.COURSES.ADD_MATERIAL, payload, {
      paramIds: { courseId },
    }),

  updateMaterial: (courseId, payload) =>
    httpClient.patch(ENDPOINTS.COURSES.UPDATE_MATERIAL, payload, {
      paramIds: { courseId },
    }),

  deleteMaterials: (courseId, payload) =>
    httpClient.delete(ENDPOINTS.COURSES.DELETE_MATERIALS, payload, {
      paramIds: { courseId },
    }),
};
