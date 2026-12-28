const express = require("express");
const userController = require("../controllers/user-controller");
const { authenticate, authorize } = require("../middleware/auth-middleware");

const router = express.Router();

router.use(authenticate);

// Hồ sơ cá nhân (STUDENT & LECTURER): xem đầy đủ personal_info của chính mình
router.get("/me", authorize(["STUDENT", "LECTURER"]), userController.getMe);

// STUDENT: xem bạn cùng lớp và giảng viên các lớp tham gia (ẩn personal_info)
router.get(
  "/me/:classId/classmates",
  authorize(["STUDENT"]),
  userController.getClassmates,
);
router.get(
  "/me/:classId/lecturers",
  authorize(["STUDENT"]),
  userController.getMyLecturers,
);

// LECTURER: xem danh sách sinh viên trong lớp phụ trách (ẩn personal_info)
router.get(
  "/me/:classId/students",
  authorize(["LECTURER"]),
  userController.getStudentsByClass,
);
router.get(
  "/me/students",
  authorize(["LECTURER"]),
  userController.getStudentsByTeacher,
);

// ADMIN: xem & tìm kiếm sinh viên / giảng viên (lọc bỏ personal_info khi trả về)
router.get("/students", authorize(["ADMIN"]), userController.getAllStudents);
router.get(
  "/students/search",
  authorize(["ADMIN"]),
  userController.searchStudents,
);
router.get("/lecturers", authorize(["ADMIN"]), userController.getAllLecturers);
router.get(
  "/lecturers/search",
  authorize(["ADMIN"]),
  userController.searchLecturers,
);

// Cập nhật thông tin:
// - ADMIN: cập nhật thông tin của user theo :id (ngoại trừ id & personal_info)
// - STUDENT / LECTURER: chỉ cập nhật personalInfo của chính mình
router.patch(
  "/:id",
  authorize(["ADMIN", "STUDENT", "LECTURER"]),
  userController.update,
);

module.exports = router;
