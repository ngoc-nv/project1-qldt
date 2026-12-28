const express = require("express");

const router = express.Router();
const authRouter = require("./auth-route");
const majorRouter = require("./major-route");
const classroomRouter = require("./classroom-route");
const courseRouter = require("./course-route");
const scheduleRouter = require("./schedule-route");
const userRouter = require("./user-route");
const classRouter = require("./class-route");
const attendanceRouter = require("./attendance-route");
const assignmentRouter = require("./assignment-route");
const communicationRouter = require("./communication-route");

// Kiểm tra trạng thái hoạt động của API
router.get("/health", (req, res) => {
  return res.status(200).json({
    success: true,
    message: "API is running",
    timestamp: new Date().toISOString(),
  });
});

// Gom các module route
router.use("/auth", authRouter);
router.use("/majors", majorRouter);
router.use("/classrooms", classroomRouter);
router.use("/courses", courseRouter);
router.use("/schedules", scheduleRouter);
router.use("/users", userRouter);
router.use("/classes", classRouter);
router.use("/attendances", attendanceRouter);
router.use("/assignments", assignmentRouter);
router.use("/communications", communicationRouter);

// Xử lý khi không khớp bất kỳ route nào
router.use((req, res) => {
  return res.status(404).json({
    success: false,
    message: `Không tìm thấy đường dẫn: ${req.method} ${req.originalUrl}`,
    data: null,
  });
});

module.exports = router;
