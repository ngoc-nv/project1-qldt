const CustomError = require("./base-error");

// 1002 - Số lượng Parameter không đầy đủ
class ParameterNotEnoughError extends CustomError {
  constructor(message = "Parameter is not enought.") {
    super(400, "1002", message);
  }
}

module.exports = ParameterNotEnoughError;
