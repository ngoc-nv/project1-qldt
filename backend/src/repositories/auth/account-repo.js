const { pool } = require("../../config/db-config");
const { Account } = require("../../models/auth-model");

/**
 * Truy cập dữ liệu tài khoản (`accounts`) phục vụ xác thực, bảo mật đăng nhập và phân giải người nhận thông báo.
 */
class AccountRepository {
  /**
   * Tạo bản ghi tài khoản mới trong bảng `accounts`.
   */
  async create({ id, email, hashedPassword, role }, db = pool) {
    const runner = db ?? pool;
    const text = `INSERT INTO accounts(id, email, password, role)
                  VALUES ($1, $2, $3, $4)`;
    await runner.query(text, [id, email, hashedPassword, role]);
  }

  /**
   * Tìm tài khoản theo `id` đang ở trạng thái `ACTIVE` và không nằm trong thời gian bị khóa tạm.
   */
  async findByID(id, db = pool) {
    const runner = db ?? pool;
    const text = `
      SELECT * FROM accounts 
      WHERE id = $1 
        AND status = 'ACTIVE'
        AND (locked_until IS NULL OR locked_until < NOW());`;
    const result = await runner.query(text, [id]);
    if (result.rowCount == 0) return { result: null };
    else return { result: new Account(result.rows[0]) };
  }

  /**
   * Tìm tài khoản theo id không lọc status/locked_until.
   */
  async findRawById(id, db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(`SELECT * FROM accounts WHERE id = $1;`, [
      id,
    ]);
    if (result.rowCount === 0) return { result: null };
    return { result: new Account(result.rows[0]) };
  }

  /**
   * Tìm tài khoản theo `email` đang ở trạng thái `ACTIVE` và không nằm trong thời gian bị khóa tạm.
   */
  async findByEmail(email, db = pool) {
    const runner = db ?? pool;
    const text = `
      SELECT * FROM accounts 
      WHERE email = $1 
        AND status = 'ACTIVE'
        AND (locked_until IS NULL OR locked_until < NOW());`;
    const result = await runner.query(text, [email]);
    if (result.rowCount == 0) return { result: null };
    else return { result: new Account(result.rows[0]) };
  }

  /**
   * Tăng bộ đếm số lần đăng nhập thất bại (`failed_login_count`) thêm 1 và trả về bản ghi tài khoản cập nhật.
   */
  async registerFailedLogin(id, db = pool) {
    const runner = db ?? pool;
    const text = `
      UPDATE accounts
      SET failed_login_count = failed_login_count + 1
      WHERE id = $1
      RETURNING *;
    `;
    const result = await runner.query(text, [id]);
    if (result.rowCount == 0) return { result: null };
    else return { result: new Account(result.rows[0]) };
  }

  /**
   * Khóa tạm thời tài khoản trong `lockMinutes` phút kể từ thời điểm hiện tại (`NOW()`) và reset bộ đếm đăng nhập sai.
   */
  async lockTemporary({ id, lockMinutes }, db = pool) {
    const runner = db ?? pool;
    const text = `
      UPDATE accounts
      SET 
        status = 'LOCKED',
        failed_login_count = 0,
        locked_until = NOW() + make_interval(mins => $2)
      WHERE id = $1;`;
    await runner.query(text, [id, Number(lockMinutes)]);
  }

  /**
   * Khóa tài khoản
   */
  async lock(id, db = pool) {
    const runner = db ?? pool;
    await runner.query(
      `UPDATE accounts
       SET status = 'LOCKED', failed_login_count = 0, locked_until = NULL
       WHERE id = $1;`,
      [id],
    );
  }

  /**
   * Mở khóa tài khoản
   */
  async unlock(id, db = pool) {
    const runner = db ?? pool;
    await runner.query(
      `UPDATE accounts
       SET status = 'ACTIVE', failed_login_count = 0, locked_until = NULL
       WHERE id = $1;`,
      [id],
    );
  }

  /**
   * Ghi nhận đăng nhập thành công: cập nhật `last_login_at`, xóa mốc khóa tạm (`locked_until`) và đặt lại `failed_login_count = 0`.
   */
  async registerSuccessfulLogin(id, db = pool) {
    const runner = db ?? pool;
    const text = `
      UPDATE accounts
      SET last_login_at = NOW(), locked_until = NULL, failed_login_count = 0
      WHERE id = $1;`;
    await runner.query(text, [id]);
  }

  /**
   * Cập nhật mật khẩu đã băm (`password`) và mốc thời gian đổi mật khẩu (`last_password_change`).
   */
  async updatePassword({ id, passwordHash }, db = pool) {
    const runner = db ?? pool;
    const text = `
      UPDATE accounts
      SET password = $2, last_password_change = NOW() 
      WHERE id = $1;`;
    await runner.query(text, [id, passwordHash]);
  }

  /**
   * Cập nhật trạng thái tài khoản (`status`) và reset trạng thái khóa/đếm lỗi đăng nhập.
   */
  async updateStatus({ id, status }, db = pool) {
    const runner = db ?? pool;
    const text = `
      UPDATE accounts
      SET status = $2, failed_login_count = 0, locked_until = NULL
      WHERE id = $1;`;
    await runner.query(text, [id, status]);
  }

  /**
   * Xóa các tài khoản theo danh sách `ids`.
   */
  async delete(ids, db = pool) {
    const runner = db ?? pool;
    const text = `
      DELETE FROM accounts
      WHERE id = ANY($1);`;
    await runner.query(text, [ids]);
  }

  /**
   * Dọn dẹp các mốc khóa tạm (`locked_until`) đã hết hạn (`locked_until <= NOW()`).
   */
  async clean(db = pool) {
    const runner = db ?? pool;
    const text = `
      UPDATE accounts
      SET locked_until = NULL
      WHERE locked_until IS NOT NULL AND locked_until <= NOW();
    `;
    await runner.query(text);
  }

  /**
   * Lấy danh sách toàn bộ tài khoản (chỉ trường `id` bọc trong `Account`).
   */
  async getAll(db = pool) {
    const runner = db ?? pool;
    const result = await runner.query(
      `SELECT id
       FROM accounts;`,
    );
    return result.rows.map((row) => new Account(row));
  }

  /**
   * Lọc và trả về các tài khoản có vai trò `STUDENT` nằm trong danh sách `ids`.
   */
  async resolveStudentAccountIds(ids = [], db = pool) {
    const runner = db ?? pool;
    // Loại bỏ giá trị rỗng/null và trùng lặp trước khi truy vấn `ANY($1::text[])`.
    const cleanIds = [...new Set((ids || []).filter(Boolean))];
    if (cleanIds.length === 0) return [];

    const result = await runner.query(
      `SELECT DISTINCT a.id
       FROM accounts a
       WHERE a.role = 'STUDENT'
       AND a.id = ANY($1::text[]);`,
      [cleanIds],
    );
    return result.rows.map((row) => new Account(row));
  }

  /**
   * Lọc và trả về các tài khoản có vai trò `LECTURER` nằm trong danh sách `ids`.
   */
  async resolveLecturerAccountIds(ids = [], db = pool) {
    const runner = db ?? pool;
    const cleanIds = [...new Set((ids || []).filter(Boolean))];
    if (cleanIds.length === 0) return [];

    const result = await runner.query(
      `SELECT DISTINCT a.id
       FROM accounts a
       WHERE a.role = 'LECTURER'
       AND a.id = ANY($1::text[]);`,
      [cleanIds],
    );
    return result.rows.map((row) => new Account(row));
  }

  /**
   * Lọc và trả về các tài khoản có vai trò `STUDENT` hoặc `LECTURER` nằm trong danh sách `ids`.
   */
  async resolveStudentOrLecturerAccountIds(ids = [], db = pool) {
    const runner = db ?? pool;
    const cleanIds = [...new Set((ids || []).filter(Boolean))];
    if (cleanIds.length === 0) return [];

    const result = await runner.query(
      `SELECT DISTINCT a.id
       FROM accounts a
       WHERE a.role IN ('STUDENT', 'LECTURER')
       AND a.id = ANY($1::text[]);`,
      [cleanIds],
    );
    return result.rows.map((row) => new Account(row));
  }
}

module.exports = new AccountRepository();
