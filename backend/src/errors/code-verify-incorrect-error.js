const CustomError = require("./base-error");

// 9993 - Mã xác thực không đúng
class CodeVerifyIncorrectError extends CustomError {
  constructor(message = "Code verify is incorrect") {
    super(400, "9993", message);
  }
}

module.exports = CodeVerifyIncorrectError;
