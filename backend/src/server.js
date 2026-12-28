const app = require("./index");
const config = require("./config/env-config");
const { checkConnection } = require("./config/db-config");
const { startCleanupJob, stopCleanupJob } = require("./services/cron-service");

const server = app.listen(config.app.port, async () => {
  console.log(
    `Server đang chạy tại cổng: ${config.app.port} [Môi trường: ${config.app.env}]`,
  );
  const isConnected = await checkConnection();
  if (!isConnected) {
    process.exit(1);
  }
  startCleanupJob();
});

server.on("error", (error) => {
  console.error("[server]: Lỗi khi khởi động server:", error.message);
  process.exit(1);
});

function shutdown(signal) {
  console.log(`[server]: Nhận tín hiệu ${signal}, đang đóng server...`);
  stopCleanupJob();

  server.close((err) => {
    if (err) {
      console.error("[server]: Lỗi khi đóng server:", err.message);
      process.exit(1);
    }
    console.log("[server]: Đã đóng server gọn gàng.");
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
