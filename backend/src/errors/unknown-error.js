const CustomError = require("./base-error");

// 1005 - Lỗi không xác định
class UnknownError extends CustomError {
  constructor(message = "Unknown error.") {
    super(500, "1005", message);
  }
}

module.exports = UnknownError;
