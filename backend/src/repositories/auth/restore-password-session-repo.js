const { pool } = require("../../config/db-config");
const { RestorePasswordSession } = require("../../models/auth-model");

/**
 * Truy cập dữ liệu token khôi phục mật khẩu (`password_restore_tokens`).
 */
class RestorePasswordSessionRepository {
  /**
   * Tạo bản ghi token khôi phục mật khẩu mới với trạng thái chưa sử dụng (`is_used = false`, `attempt_count = 0`).
   *
   * @param {Object} params
   * @param {string} params.accountId - ID tài khoản yêu cầu đặt lại mật khẩu.
   * @param {string} params.token - Token hoặc mã xác thực khôi phục mật khẩu.
   * @param {Date|string} params.expiresAt - Thời điểm hết hạn của token.
   * @param {string|null} [params.ipAddress=null] - Địa chỉ IP gửi yêu cầu.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async create({ accountId, token, expiresAt, ipAddress = null }, db = pool) {
    const runner = db ?? pool;
    const text = `INSERT INTO password_restore_tokens(account_id, token, expires_at, ip_address, is_used, attempt_count)
                  VALUES ($1, $2, $3, $4, false, 0)`;
    await runner.query(text, [accountId, token, expiresAt, ipAddress]);
  }

  /**
   * Lấy bản ghi token khôi phục mật khẩu còn hiệu lực (`is_used = false` và `expires_at > NOW()`)
   * và mới nhất theo `accountId` (`account_id`).
   *
   * @param {string|null|undefined} id - ID tài khoản (`account_id`).
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<{ result: RestorePasswordSession|null }>}
   */
  async getPasswordRestoreToken(id, db = pool) {
    const runner = db ?? pool;
    // Chỉ lấy token chưa dùng và chưa hết hạn để tránh xử lý nhầm token cũ/đã hết hạn.
    const text = `
      SELECT * FROM password_restore_tokens 
      WHERE account_id = $1 AND is_used = false AND expires_at > NOW()
      LIMIT 1;
    `;
    const result = await runner.query(text, [id]);
    if (result.rowCount == 0) return { result: null };
    return { result: new RestorePasswordSession(result.rows[0]) };
  }

  /**
   * Đánh dấu token khôi phục mật khẩu là đã sử dụng (`is_used = true`) nếu chưa dùng và còn hạn (`expires_at > NOW()`).
   *
   * @param {string} id - ID tài khoản (`account_id`).
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async markTokenAsUsed(id, db = pool) {
    const runner = db ?? pool;
    // Cập nhật có điều kiện `is_used = false AND expires_at > NOW()` giúp đảm bảo tính nguyên tử khi dùng token.
    const text = `
      UPDATE password_restore_tokens 
      SET is_used = true 
      WHERE account_id = $1 AND is_used = false AND expires_at > NOW();
    `;
    await runner.query(text, [id]);
  }
  /**
   * Tăng số lần nhập sai token (`attempt_count`) thêm 1 cho các bản ghi thuộc tài khoản `id`.
   *
   * @param {string} id - ID tài khoản (`account_id`).
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async incrementAttemptCount(id, db = pool) {
    const runner = db ?? pool;
    const text = `
      UPDATE password_restore_tokens 
      SET attempt_count = attempt_count + 1 
      WHERE account_id = $1
    `;
    await runner.query(text, [id]);
  }

  /**
   * Xóa toàn bộ token khôi phục mật khẩu của một tài khoản (`account_id`).
   *
   * @param {string} account_id - ID tài khoản.
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async deleteByAccountId(account_id, db = pool) {
    const runner = db ?? pool;
    const text = `
      DELETE FROM password_restore_tokens 
      WHERE account_id = $1;`;
    await runner.query(text, [account_id]);
  }

  /**
   * Xóa các token đã hết hạn (`expires_at < NOW()`) hoặc đã được sử dụng (`is_used = TRUE`).
   *
   * @param {import("pg").Pool|import("pg").PoolClient} [db=pool]
   * @returns {Promise<void>}
   */
  async clean(db = pool) {
    const runner = db ?? pool;
    const text = `
      DELETE FROM password_restore_tokens 
      WHERE expires_at < NOW() OR is_used = TRUE;`;
    await runner.query(text);
  }
}

module.exports = new RestorePasswordSessionRepository();
