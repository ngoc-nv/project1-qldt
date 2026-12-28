const config = require("../config/env-config");
const errorHandler = (err, req, res, next) => {
  let httpStatus = err.httpStatus || 500;
  let message = err.message || "Lỗi hệ thống nội bộ";

  if (config.app.env === "dev")
    console.error(`[Error] ${httpStatus} - `, err.stack);

  return res.status(httpStatus).json({
    success: false,
    message: message,
  });
};

module.exports = errorHandler;
