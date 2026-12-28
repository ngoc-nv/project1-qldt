const jwt = require("jsonwebtoken");
const config = require("../config/env-config");
const ParameterNotEnoughError = require("../errors/parameter-not-enough-error");
const TokenInvalidError = require("../errors/token-invalid-error");

function signAccessToken(privateClaims, jwtID) {
  return jwt.sign(
    {
      ...privateClaims,
      jti: jwtID,
    },
    config.jwt.accessTokenSecret,
    {
      algorithm: config.jwt.algorithm,
      expiresIn: Math.floor(config.jwt.accessTokenExpiresIn / 1000),
    },
  );
}

function signRefreshToken(privateClaims, jwtID) {
  return jwt.sign(
    {
      ...privateClaims,
      jti: jwtID,
    },
    config.jwt.refreshTokenSecret,
    {
      algorithm: config.jwt.algorithm,
      expiresIn: Math.floor(config.jwt.refreshTokenExpiresIn / 1000),
    },
  );
}

function verifyAccessToken(token) {
  if (!token) {
    throw new ParameterNotEnoughError("Thiếu Access Token");
  }
  try {
    return jwt.verify(token, config.jwt.accessTokenSecret, {
      algorithms: [config.jwt.algorithm],
    });
  } catch (error) {
    throw new TokenInvalidError("Access Token không hợp lệ hoặc hết hạn");
  }
}

function verifyRefreshToken(token) {
  if (!token) {
    throw new ParameterNotEnoughError("Thiếu Refresh Token");
  }
  try {
    return jwt.verify(token, config.jwt.refreshTokenSecret, {
      algorithms: [config.jwt.algorithm],
    });
  } catch (error) {
    throw new TokenInvalidError("Refresh Token không hợp lệ hoặc hết hạn");
  }
}

module.exports = {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
};
