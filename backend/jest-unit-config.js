const baseConfig = require("./jest-base-config");

module.exports = {
  ...baseConfig,
  displayName: "UNIT",
  testMatch: [
    "<rootDir>/__tests__/unit/**/*.test.js",
    "<rootDir>/__tests__/unit/**/*-test.js",
  ],
  // Bỏ qua các thư mục không cần quét test
  testPathIgnorePatterns: ["/node_modules/", "/__tests__/int/"],
  // Chạy file setup trước khi môi trường test được khởi tạo
  setupFiles: ["<rootDir>/__tests__/setup-unit.js"],
  // Thu thập coverage cho toàn bộ src (loại trừ server.js và config)
  collectCoverageFrom: ["src/**/*.js", "!src/server.js", "!src/config/**"],
  // Thời gian chờ tối đa cho mỗi test case (ms)
  testTimeout: 5000,
};
