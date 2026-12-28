const cron = require("node-cron");
const accountRepository = require("../repositories/auth/account-repo");
const sessionRepository = require("../repositories/auth/login-session-repo");
const resetTokenRepository = require("../repositories/auth/restore-password-session-repo");

/**
 * Cờ chống chạy chồng chéo (overlap) khi lần dọn dẹp trước chưa hoàn tất.
 * @type {boolean}
 */
let isCleaning = false;

/**
 * Tham chiếu tác vụ cron đang hoạt động.
 * @type {import("node-cron").ScheduledTask|null}
 */
let cleanupTask = null;

/**
 * Thực thi một bước dọn dẹp dữ liệu và ghi log kết quả, cô lập lỗi để không làm gián đoạn các bước sau.
 *
 * @param {string} label - Nhãn mô tả bước dọn dẹp để phục vụ ghi log.
 * @param {Function} fn - Hàm bất đồng bộ thực hiện dọn dẹp (`() => Promise<any>`).
 * @returns {Promise<void>}
 */
async function runStep(label, fn) {
  try {
    await fn();
    // Dùng console.log thay vì console.error vì đây là log hoàn tất bước thành công.
    console.log(`[CleanupJob] Dọn dẹp ${label}`);
  } catch (error) {
    console.error(`[CleanupJob] Lỗi khi dọn dẹp ${label}:`, error);
  }
}

/**
 * Khởi động cron job định kỳ dọn dẹp tài khoản, phiên đăng nhập và token đặt lại mật khẩu hết hạn/không còn hiệu lực.
 * Nếu job đã được khởi tạo thì trả về instance hiện có để tránh đăng ký trùng lịch.
 *
 * @returns {import("node-cron").ScheduledTask} Instance tác vụ cron đã lập lịch.
 */
function startCleanupJob() {
  if (cleanupTask) return cleanupTask;

  // Chạy mỗi 2 phút.
  cleanupTask = cron.schedule("*/2 * * * *", async () => {
    // Bỏ qua chu kỳ hiện tại nếu lần chạy trước vẫn đang xử lý để tránh khóa/tranh chấp DB.
    if (isCleaning) return;
    isCleaning = true;

    try {
      await runStep("accounts", () => accountRepository.clean());
      await runStep("login sessions", () => sessionRepository.clean());
      await runStep("reset tokens", () => resetTokenRepository.clean());
    } finally {
      isCleaning = false;
    }
  });

  return cleanupTask;
}

/**
 * Dừng và giải phóng tác vụ cron dọn dẹp nếu đang chạy.
 *
 * @returns {void}
 */
function stopCleanupJob() {
  if (cleanupTask) {
    cleanupTask.stop();
    cleanupTask = null;
  }
}

module.exports = { startCleanupJob, stopCleanupJob };
