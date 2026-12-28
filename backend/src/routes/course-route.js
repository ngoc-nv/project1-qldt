const express = require("express");
const courseController = require("../controllers/course-controller");
const { authenticate, authorize } = require("../middleware/auth-middleware");

const router = express.Router();

// Yêu cầu đăng nhập
router.use(authenticate);

// Xem danh sách & tìm kiếm môn học
router.get(
  "/",
  authorize(["ADMIN", "LECTURER", "STUDENT"]),
  courseController.getAll,
);
router.get(
  "/search",
  authorize(["ADMIN", "LECTURER", "STUDENT"]),
  courseController.getByOptions,
);

// Quản lý môn học: chỉ ADMIN
router.post("/", authorize(["ADMIN"]), courseController.create);
router.patch("/:id", authorize(["ADMIN"]), courseController.update);
router.delete("/", authorize(["ADMIN"]), courseController.remove);

// Quản lý tài liệu học tập: chỉ LECTURER
router.get(
  "/:courseId/materials",
  authorize(["LECTURER", "STUDENT"]),
  courseController.getAllLearningMaterials,
);

router.post(
  "/:courseId/materials",
  authorize(["LECTURER"]),
  courseController.addMaterial,
);

router.patch(
  "/:courseId/materials",
  authorize(["LECTURER"]),
  courseController.updateMaterial,
);

// Xóa tài liệu học tập của một môn
router.delete(
  "/:courseId/materials",
  authorize(["LECTURER"]),
  courseController.removeMaterials,
);

module.exports = router;
