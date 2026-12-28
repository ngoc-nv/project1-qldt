const express = require("express");
const majorController = require("../controllers/major-controller");
const { authenticate, authorize } = require("../middleware/auth-middleware");

const router = express.Router();

// ==========================================
// PROTECTED ROUTES (Yêu cầu đã đăng nhập và chỉ dành cho ADMIN)
// ==========================================

// Yêu cầu đăng nhập cho toàn bộ route của Major
router.use(authenticate);
router.use(authorize(["ADMIN"]));

// Lấy danh sách tất cả chuyên ngành
router.get("/", majorController.getAll);

// Tìm kiếm chuyên ngành theo id / name
router.get("/search", majorController.getByOptions);

// Tạo chuyên ngành mới
router.post("/", majorController.create);

// Cập nhật chuyên ngành theo id
router.patch("/:id", majorController.update);

// Xóa nhiều chuyên ngành theo danh sách
router.delete("/", majorController.remove);

module.exports = router;
