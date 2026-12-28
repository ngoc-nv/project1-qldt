const CustomError = require("./base-error");

// 9994 - Không có dữ liệu hoặc không còn dữ liệu
class NoDataError extends CustomError {
  constructor(message = "No Data or end of list data") {
    super(404, "9994", message);
  }
}

module.exports = NoDataError;
