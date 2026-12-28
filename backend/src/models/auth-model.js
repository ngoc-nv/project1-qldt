class Account {
  constructor({
    id,
    email = "",
    password = "",
    role = "",
    status = "",
    created_at = "",
    last_login_at = "",
    failed_login_count = "",
    locked_until = "",
    last_password_change = "",
  }) {
    this.id = id;
    this.email = email;
    this.password = password;
    this.role = role;
    this.status = status;
    this.createdAt = created_at;
    this.lastLoginAt = last_login_at;
    this.failedLoginCount = failed_login_count;
    this.lockedUntil = locked_until;
    this.lastPasswordChange = last_password_change;
  }
}

class Session {
  constructor({ id, account_id, created_at }) {
    this.id = id;
    this.accountId = account_id;
    this.createdAt = created_at;
  }
}

class LogInSession extends Session {
  constructor({
    id,
    account_id,
    refresh_token,
    device_info,
    ip_address,
    expires_at,
    created_at,
    jti,
  }) {
    super({ id, account_id, created_at });
    this.refreshToken = refresh_token;
    this.deviceInfo = device_info;
    this.ipAddress = ip_address;
    this.expiresAt = expires_at;
    this.jwtId = jti;
  }
}

class RestorePasswordSession extends Session {
  constructor({
    id,
    account_id,
    token,
    expires_at,
    is_used,
    created_at,
    attempt_count,
    ip_address,
  }) {
    super({ id, account_id, created_at });
    this.token = token;
    this.expiresAt = expires_at;
    this.isUsed = is_used;
    this.attemptCount = attempt_count;
    this.ipAddress = ip_address;
  }
}

module.exports = {
  Account,
  LogInSession,
  RestorePasswordSession,
};
