const { verifyAccessToken } = require("../utils/jwt-util");
const ParameterNotEnoughError = require("../errors/parameter-not-enough-error");
const TokenInvalidError = require("../errors/token-invalid-error");
const NotAccessError = require("../errors/not-access-error");

function extractBearerToken(authHeader) {
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

function authenticate(req, res, next) {
  try {
    const token = extractBearerToken(req.headers["authorization"]);

    if (!token) {
      throw new ParameterNotEnoughError("Không tìm thấy access token");
    }

    const { id, email, role } = verifyAccessToken(token);
    req.user = { id, email, role };
    return next();
  } catch (error) {
    if (error instanceof ParameterNotEnoughError) {
      return next(error);
    }
    return next(
      new TokenInvalidError("Access Token không hợp lệ hoặc hết hạn"),
    );
  }
}

function authorize(allowedRoles) {
  const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];

  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(
        new NotAccessError(
          "Truy cập bị từ chối! Bạn không có quyền thực hiện hành động này",
        ),
      );
    }
    return next();
  };
}

module.exports = { authenticate, authorize };
