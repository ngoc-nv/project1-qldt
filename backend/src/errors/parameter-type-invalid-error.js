const CustomError = require("./base-error");

// 1003 - Kiểu tham số không đúng đắn
class ParameterTypeInvalidError extends CustomError {
  constructor(message = "Parameter type is invalid.") {
    super(400, "1003", message);
  }
}

module.exports = ParameterTypeInvalidError;
