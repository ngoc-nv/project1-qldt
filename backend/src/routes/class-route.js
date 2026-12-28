const express = require("express");
const classController = require("../controllers/class-controller");
const { authenticate, authorize } = require("../middleware/auth-middleware");

const router = express.Router();

router.use(authenticate);

// Xem danh sách & chi tiết lớp học
router.get(
  "/",
  authorize(["ADMIN", "LECTURER", "STUDENT"]),
  classController.getAll,
);
router.get(
  "/:id",
  authorize(["ADMIN", "LECTURER", "STUDENT"]),
  classController.getById,
);

// Quản lý lớp học: chỉ ADMIN
router.post("/", authorize(["ADMIN"]), classController.create);
router.patch("/:id", authorize(["ADMIN"]), classController.update);
router.delete("/", authorize(["ADMIN"]), classController.remove);

// Quản lý sinh viên & trợ giảng trong lớp
router.post("/:id/student", authorize(["ADMIN"]), classController.addStudent);
router.delete(
  "/:id/student/:studentId",
  authorize(["ADMIN"]),
  classController.removeStudent,
);
router.put(
  "/:id/assistant",
  authorize(["ADMIN", "LECTURER"]),
  classController.assignAssistant,
);
router.delete("/staff", authorize(["ADMIN"]), classController.removeStaff);

module.exports = router;
