import { httpClient } from "../../../core/api/httpClient";
import { ENDPOINTS } from "../../../core/api/endpoints";

export const authApi = {
  // Đăng nhập
  login: (payload) =>
    httpClient.post(ENDPOINTS.AUTH.LOGIN, payload, {
      skipAuth: true,
    }),

  // Đăng xuất khỏi thiết bị hiện tại
  logout: (payload) => httpClient.post(ENDPOINTS.AUTH.LOGOUT, payload),

  // Cấp accessToken mới
  refreshToken: (payload) =>
    httpClient.post(ENDPOINTS.AUTH.REFRESH_TOKEN, payload, { skipAuth: true }),

  // Lấy token đặt lại mật khẩu qua email
  forgotPassword: (payload) =>
    httpClient.post(ENDPOINTS.AUTH.FORGOT_PASSWORD, payload, {
      skipAuth: true,
    }),

  checkRestoreToken: (payload) =>
    httpClient.post(ENDPOINTS.AUTH.CHECK_RESTORE_TOKEN, payload, {
      skipAuth: true,
    }),

  // Đặt lại mật khẩu
  restorePassword: (payload) =>
    httpClient.post(ENDPOINTS.AUTH.RESTORE_PASSWORD, payload, {
      skipAuth: true,
    }),

  // Đăng xuất trên mọi thiết bị
  logoutAll: (payload) => httpClient.post(ENDPOINTS.AUTH.LOGOUT_ALL, payload),

  // Cập nhật mật khẩu hiện tại
  changePassword: (payload) =>
    httpClient.patch(ENDPOINTS.AUTH.CHANGE_PASSWORD, payload),

  register: (payload) => httpClient.post(ENDPOINTS.AUTH.REGISTER, payload),

  // Xóa nhiều tài khoản
  deleteBulk: (payload) =>
    httpClient.delete(ENDPOINTS.AUTH.DELETE_BULK, payload),

  // Khóa tài khoản
  lockAccount: (id) =>
    httpClient.post(ENDPOINTS.AUTH.LOCK_ACCOUNT, null, {
      paramIds: { id },
    }),

  // Khóa tài khoản tạm thời
  lockTemporary: (id, lockMinutes) =>
    httpClient.post(
      ENDPOINTS.AUTH.LOCK_TEMPORARY,
      { lockMinutes },
      { paramIds: { id } },
    ),

  // Mở khóa tài khoản
  unlockAccount: (id) =>
    httpClient.post(ENDPOINTS.AUTH.UNLOCK, null, {
      paramIds: { id },
    }),
};
