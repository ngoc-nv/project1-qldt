const express = require("express");
const scheduleController = require("../controllers/schedule-controller");
const { authenticate, authorize } = require("../middleware/auth-middleware");

const router = express.Router();

// Toàn bộ chức năng schedule chỉ dành cho ADMIN
router.use(authenticate);

// Xem cấu hình lịch hiện tại
router.get("/config", authorize(["ADMIN"]), scheduleController.getConfig);

// Tạo / cập nhật cấu hình lịch và sinh lại toàn bộ ca học
router.post("/config", authorize(["ADMIN"]), scheduleController.saveConfig);

// Xem danh sách toàn bộ ca học
router.get(
  "/",
  authorize(["ADMIN", "LECTURER", "STUDENT"]),
  scheduleController.getAll,
);

module.exports = router;
