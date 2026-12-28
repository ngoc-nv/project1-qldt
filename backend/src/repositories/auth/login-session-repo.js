const { pool } = require("../../config/db-config");
const { LogInSession } = require("../../models/auth-model");

/**
 * Truy cập dữ liệu phiên đăng nhập (`user_sessions`) và refresh token.
 */
class LogInSessionRepository {
  /**
   * Tạo phiên đăng nhập mới và lưu refresh token vào bảng `user_sessions`.
   *
   * @param {Object} params
   * @param {string} params.accountId - ID tài khoản sở hữu phiên.
   * @param {string} params.refreshToken - Refresh token (hoặc mã định danh token tương ứng).
   * @param {string|null} [params.deviceInfo] - Thông tin thiết bị/trình duyệt.
   * @param {string|null} [params.ipAddress] - Địa chỉ IP của client.
   * @param {Date|string} params.expiresAt - Thời điểm hết hạn của phiên.
   * @param {string} params.jti - JWT ID duy nhất của token.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async create(
    { accountId, refreshToken, deviceInfo, ipAddress, expiresAt, jti },
    db = pool,
  ) {
    const runner = db ?? pool;
    const text = `INSERT INTO user_sessions(account_id, refresh_token, device_info, ip_address, expires_at, jti)
                  VALUES ($1, $2, $3, $4, $5, $6)`;
    await runner.query(text, [
      accountId,
      refreshToken,
      deviceInfo,
      ipAddress,
      expiresAt,
      jti,
    ]);
  }

  /**
   * Lấy các phiên đăng nhập của một tài khoản.
   * Lưu ý: kiểm tra lại `expires_at > NOW()` nếu muốn lấy phiên còn hạn thay vì phiên đã hết hạn (`expires_at < NOW()`).
   *
   * @param {string} accountId - ID tài khoản.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<{ result: Array<LogInSession>|null }>}
   */
  async getByAccountId(accountId, db = pool) {
    const runner = db ?? pool;
    const text = `
      SELECT * FROM user_sessions 
      WHERE account_id = $1 AND expires_at > NOW();`;
    const result = await runner.query(text, [accountId]);
    if (result.rowCount == 0) return { result: null };
    return {
      result: result.rows.map((session) => new LogInSession(session)),
    };
  }

  /**
   * Tìm phiên đăng nhập theo `refreshToken`.
   *
   * @param {string} refreshToken - Refresh token cần tra cứu.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<{ result: LogInSession|null }>}
   */
  async getByRefreshToken(refreshToken, db = pool) {
    const runner = db ?? pool;
    const text = "SELECT * FROM user_sessions WHERE refresh_token = $1";
    const result = await runner.query(text, [refreshToken]);
    if (result.rowCount == 0) return { result: null };
    return { result: new LogInSession(result.rows[0]) };
  }

  /**
   * Xóa phiên đăng nhập theo `refreshToken` (đăng xuất trên thiết bị hiện tại).
   *
   * @param {string} refreshToken
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async deleteByRefreshToken(refreshToken, db = pool) {
    const runner = db ?? pool;
    const text = "DELETE FROM user_sessions WHERE refresh_token = $1";
    await runner.query(text, [refreshToken]);
  }

  /**
   * Xóa toàn bộ phiên đăng nhập của một tài khoản (đăng xuất khỏi mọi thiết bị).
   */
  async deleteByAccountId(accountId, db = pool) {
    const runner = db ?? pool;
    const text = "DELETE FROM user_sessions WHERE account_id = $1";
    await runner.query(text, [accountId]);
  }

  /**
   * Xóa toàn bộ phiên đăng nhập của danh sách tài khoản `accountIds`.
   *
   * @param {Array<string>} accountIds
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async deleteByAccountIds(accountIds, db = pool) {
    const runner = db ?? pool;
    const text = "DELETE FROM user_sessions WHERE account_id = ANY($1)";
    await runner.query(text, [accountIds]);
  }

  /**
   * Xóa các phiên đăng nhập đã hết hạn (`expires_at < NOW()`).
   *
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async clean(db = pool) {
    const runner = db ?? pool;
    const text = `
      DELETE FROM user_sessions 
      WHERE expires_at < NOW();`;
    await runner.query(text);
  }
}

module.exports = new LogInSessionRepository();
