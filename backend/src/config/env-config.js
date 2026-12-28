const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");
const UnknownError = require("../errors/unknown-error");

// const SUPPORTED_ENVS = ["development", "test", "production"];
const SUPPORTED_ENVS = ["dev", "test"];

const rawEnv = (process.env.NODE_ENV || "dev").trim().toLowerCase();
const currentEnv = SUPPORTED_ENVS.includes(rawEnv) ? rawEnv : "dev";
process.env.NODE_ENV = currentEnv;

const envFilePath = path.resolve(process.cwd(), `.env.${currentEnv}`);
if (fs.existsSync(envFilePath)) {
  dotenv.config({ path: envFilePath, override: false });
} else if (!process.env.PORT && !process.env.DB_HOST) {
  throw new UnknownError(
    `[Config] Không tìm thấy file cấu hình môi trường: ${envFilePath}`,
  );
}

dotenv.config({ path: envFilePath });

module.exports = {
  app: {
    port: Number.parseInt(process.env.PORT, 10),
    env: process.env.NODE_ENV,
  },
  db: {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: Number.parseInt(process.env.DB_PORT, 10),
  },
  jwt: {
    algorithm: process.env.ALGORITHM,
    accessTokenSecret: process.env.ACCESS_TOKEN_SECRET,
    refreshTokenSecret: process.env.REFRESH_TOKEN_SECRET,
    accessTokenExpiresIn: Number.parseInt(process.env.ACCESS_TOKEN_EXLIFE),
    refreshTokenExpiresIn: Number.parseInt(process.env.REFRESH_TOKEN_EXLIFE),
  },
  pw: {
    saltRounds: Number.parseInt(process.env.BCRYPT_SALT_ROUNDS),
    maxLoginAttempts: Number.parseInt(process.env.MAX_LOGIN_ATTEMPTS),
    timeLockAccount: Number.parseInt(process.env.TIME_LOCK_ACCOUNT),
  },
  restorePwToken: {
    restorePasswordTokenExpiresIn: Number.parseInt(
      process.env.RESTORE_PASSWORD_TOKEN_EXLIFE,
    ),
    maxRestoreAttempts: Number.parseInt(process.env.MAX_RESTORE_ATTEMPTS),
  },
  mail: {
    host: String(process.env.SMTP_HOST),
    port: Number.parseInt(process.env.SMTP_PORT),
    secure: String(process.env.SMTP_SECURE) === "true" ? true : false,
    user: String(process.env.SMTP_USER),
    pass: String(process.env.SMTP_PASS),
  },
};
