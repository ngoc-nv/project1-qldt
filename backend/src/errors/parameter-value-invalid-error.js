const CustomError = require("./base-error");

// 1004 - Giá trị của tham số không hợp lệ
class ParameterValueInvalidError extends CustomError {
  constructor(message = "Parameter value is invalid.") {
    super(400, "1004", message);
  }
}

module.exports = ParameterValueInvalidError;
