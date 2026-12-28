const CustomError = require("./base-error");

// 9995 - Không có người dùng này
class UserNotValidatedError extends CustomError {
  constructor(message = "User is not validated") {
    super(404, "9995", message);
  }
}

module.exports = UserNotValidatedError;
