const CustomError = require("./base-error");

// 9997 - Phương thức không đúng
class MethodInvalidError extends CustomError {
  constructor(message = "Method is invalid") {
    super(405, "9997", message);
  }
}

// 9999 - Lỗi exception
class ExceptionError extends CustomError {
  constructor(message = "Exception error.") {
    super(500, "9999", message);
  }
}

// 1001 - Lỗi mất kết nối DB hoặc thực thi câu SQL
class DbConnectionError extends CustomError {
  constructor(message = "Can not connect to DB.") {
    super(500, "1001", message);
  }
}

// 1006 - Cỡ file vượt mức cho phép
class FileSizeTooBigError extends CustomError {
  constructor(message = "File size is too big.") {
    super(413, "1006", message);
  }
}

// 1007 - Upload thất bại
class UploadFileFailedError extends CustomError {
  constructor(message = "Upload File Failed!.") {
    super(500, "1007", message);
  }
}

// 1008 - Số lượng images vượt quá quy định
class MaximumImagesError extends CustomError {
  constructor(message = "Maximum number of images.") {
    super(400, "1008", message);
  }
}

// 1010 - Hành động đã được người dùng thực hiện trước đây
class ActionDonePreviouslyError extends CustomError {
  constructor(message = "action has been done previously by this user.") {
    super(409, "1010", message);
  }
}
