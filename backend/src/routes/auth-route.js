const express = require("express");
const authController = require("../controllers/auth-controller");
const { authenticate, authorize } = require("../middleware/auth-middleware");

const router = express.Router();

// ==========================================
// PUBLIC ROUTES (Không yêu cầu Access Token)
// ==========================================

// Đăng nhập
router.post("/login", authController.login);

// Đăng xuất khỏi một thiết bị
router.post("/logout", authController.logout);

// Cấp Access Token mới từ Refresh Token
router.post("/refresh-token", authController.refreshAccessToken);

// Gửi yêu cầu quên mật khẩu
router.post("/forgot-password", authController.forgotPassword);

// Kiểm tra token khôi phục mật khẩu
router.post("/check-restore-token", authController.checkRestoreToken);

// Đặt lại mật khẩu ngoài phiên đăng nhập
router.post("/restore-password", authController.restorePassword);

// ==========================================
// PROTECTED ROUTES (Yêu cầu đã đăng nhập)
// ==========================================
router.use(authenticate);

// Đăng ký tài khoản mới (chỉ cho phép ADMIN)
router.post("/register", authorize(["ADMIN"]), authController.register);

// Đăng xuất khỏi mọi thiết bị
router.post("/logout-all", authController.logoutAll);

// Đổi mật khẩu trong phiên đăng nhập
router.patch("/change-password", authController.changePassword);

// Xóa tài khoản
router.delete("/", authorize(["ADMIN"]), authController.delete);

// Khóa tài khoản
router.post("/lock-account/:id", authController.lockAccount);

// Khóa tài khoản tạm thời
router.post("/lock-temporary/:id", authController.lockTemporary);

// Mở khóa
router.post("/unlock/:id", authController.unlockAccount);

module.exports = router;
