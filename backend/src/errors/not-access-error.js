const CustomError = require("./base-error");

// 1009 - Không có quyền truy cập tài nguyên
class NotAccessError extends CustomError {
  constructor(message = "Not access.") {
    super(403, "1009", message);
  }
}

module.exports = NotAccessError;
