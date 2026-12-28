const CustomError = require("./base-error");

// 9998 - Sai token
class TokenInvalidError extends CustomError {
  constructor(message = "Token is invalid.") {
    super(401, "9998", message);
  }
}

module.exports = TokenInvalidError;
