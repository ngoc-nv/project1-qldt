const express = require("express");
const assignmentController = require("../controllers/assignment-controller");
const { authenticate, authorize } = require("../middleware/auth-middleware");

const router = express.Router();

router.use(authenticate);

// Lấy bài tập theo lớp
router.get(
  "/classes/:classId",
  authorize(["ADMIN", "LECTURER", "STUDENT"]),
  assignmentController.getByClass,
);
// Lấy bài tập theo mã bài tập
router.get(
  "/:id",
  authorize(["ADMIN", "LECTURER", "STUDENT"]),
  assignmentController.getById,
);

// Quản lý bài tập: giảng viên / admin
router.post("/", authorize(["ADMIN", "LECTURER"]), assignmentController.create);
router.patch(
  "/:id",
  authorize(["ADMIN", "LECTURER"]),
  assignmentController.update,
);
router.delete(
  "/",
  authorize(["ADMIN", "LECTURER"]),
  assignmentController.remove,
);

// Nộp bài, xem bài nộp & chấm điểm
router.post(
  "/:id/submissions",
  authorize(["STUDENT"]),
  assignmentController.submit,
);
router.get(
  "/:id/submissions",
  authorize(["ADMIN", "LECTURER", "STUDENT"]),
  assignmentController.getSubmissions,
);
router.patch(
  "/:id/submissions/:studentId/grade",
  authorize(["ADMIN", "LECTURER"]),
  assignmentController.grade,
);

module.exports = router;
