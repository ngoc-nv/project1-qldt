const express = require("express");
const classroomController = require("../controllers/classroom-controller");
const { authenticate, authorize } = require("../middleware/auth-middleware");

const router = express.Router();

// ==========================================
// PROTECTED ROUTES (Yêu cầu đã đăng nhập và chỉ dành cho ADMIN)
// ==========================================

// Yêu cầu đăng nhập cho toàn bộ route
router.use(authenticate);
router.use(authorize(["ADMIN"]));

// Lấy danh sách tất cả phòng học
router.get("/", classroomController.getAll);

// Tìm kiếm phòng học theo id / capacity
router.get("/search", classroomController.getByOptions);

// Tạo phòng học mới
router.post("/", classroomController.create);

// Cập nhật phòng học theo id
router.patch("/:id", classroomController.update);

// Xóa nhiều phòng học theo danh sách
router.delete("/", classroomController.remove);

module.exports = router;
