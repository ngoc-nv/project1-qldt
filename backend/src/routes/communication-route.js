const express = require("express");
const communicationController = require("../controllers/communication-controller");
const { authenticate, authorize } = require("../middleware/auth-middleware");

const router = express.Router();

router.use(authenticate);

/*      Thông báo nội bộ         */
// Tạo thông báo
router.post(
  "/notifications",
  authorize(["ADMIN", "LECTURER"]),
  communicationController.createNotification,
);
// Lấy thông báo với tư cách người nhận (hộp thư đến)
router.get(
  "/notifications/received", // hoặc "/notifications/inbox"
  authorize(["LECTURER", "STUDENT"]),
  communicationController.getReceivedNotifications,
);

// Lấy thông báo với tư cách người gửi
router.get(
  "/notifications/sent",
  authorize(["ADMIN", "LECTURER"]),
  communicationController.getSentNotifications,
);
// Cập nhật nội dung
router.patch(
  "/notifications/:id",
  authorize(["ADMIN", "LECTURER"]),
  communicationController.updateNotification,
);
// Cập nhật trạng thái đã đọc
router.patch(
  "/notifications/:id/status",
  authorize(["ADMIN", "LECTURER", "STUDENT"]),
  communicationController.updateNotificationStatus,
);
// Xóa thông báo
router.delete(
  "/notifications",
  authorize(["ADMIN", "LECTURER"]),
  communicationController.removeNotifications,
);

/*          Đơn xin nghỉ         */
router.post(
  "/absence-requests",
  authorize(["STUDENT"]),
  communicationController.createAbsenceRequest,
);
router.get(
  "/absence-requests",
  authorize(["ADMIN", "LECTURER", "STUDENT"]),
  communicationController.getAbsenceRequests,
);
router.patch(
  "/absence-requests/:id/respond",
  authorize(["LECTURER"]),
  communicationController.respondAbsenceRequest,
);

module.exports = router;
