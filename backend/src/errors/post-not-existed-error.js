const CustomError = require("./base-error");

// 9992 - Bài viết không tồn tại
class PostNotExistedError extends CustomError {
  constructor(message = "Post is not existed") {
    super(404, "9992", message);
  }
}

module.exports = PostNotExistedError;
