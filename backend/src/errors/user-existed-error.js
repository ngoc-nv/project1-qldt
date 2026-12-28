const CustomError = require("./base-error");

// 9996 - Người dùng đã tồn tại
class UserExistedError extends CustomError {
  constructor(message = "User existed.") {
    super(409, "9996", message);
  }
}

module.exports = UserExistedError;
