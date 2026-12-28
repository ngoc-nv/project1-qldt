const express = require("express");
const attendanceController = require("../controllers/attendance-controller");
const { authenticate, authorize } = require("../middleware/auth-middleware");

const router = express.Router();

router.use(authenticate);

// Tạo phiên điểm danh
router.post(
  "/classes/:classId/sessions",
  authorize(["LECTURER"]),
  attendanceController.createSession,
);

// Phiên điểm danh theo lớp
router.get(
  "/classes/:classId/sessions",
  authorize(["ADMIN", "LECTURER"]),
  attendanceController.getSessionsByClass,
);

router.delete(
  "/sessions",
  authorize(["ADMIN", "LECTURER"]),
  attendanceController.deleteSessions,
);

// Chi tiết điểm danh theo phiên
router.get(
  "/classes/:classId/sessions/:sessionId/details",
  authorize(["ADMIN", "LECTURER", "STUDENT"]),
  attendanceController.getDetailsBySession,
);

router.put(
  "/classes/:classId/sessions/:sessionId/details",
  authorize(["ADMIN", "LECTURER"]),
  attendanceController.recordAttendance,
);

// Lịch sử điểm danh của sinh viên trong lớp
router.get(
  "/classes/:classId/students/me",
  authorize(["STUDENT"]),
  attendanceController.getStudentHistory,
);

module.exports = router;
