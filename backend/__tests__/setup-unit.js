process.env.NODE_ENV = "test";

jest.mock("/src/config/db-config", () => ({
  pool: {},
  transactionQuery: {},
}));

jest.mock("/src/config/env-config", () => ({
  app: { env: process.env.NODE_ENV },
  db: {},
  pw: {
    maxLoginAttempts: 5,
    timeLockAccount: 15,
  },
  jwt: {
    refreshTokenExpiresIn: 123456,
  },
  restorePwToken: {
    restorePasswordTokenExpiresIn: 15 * 60 * 1000,
    maxRestoreAttempts: 5,
  },
  mail: {},
}));
