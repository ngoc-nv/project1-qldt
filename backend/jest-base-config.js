// jest-base-config.js
module.exports = {
  // Môi trường chạy test: "node" cho backend API/service, "jsdom" cho trình duyệt
  testEnvironment: "node",
  // Tự động làm sạch thông tin gọi mock trước mỗi test
  clearMocks: true,
  // Khôi phục lại implementation gốc của spy/mock sau mỗi test
  // restoreMocks: true,
  // Hiển thị chi tiết từng test case khi chạy
  verbose: true,
};
