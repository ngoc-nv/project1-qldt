const { Pool } = require("pg");
const config = require("./env-config");

const pool = new Pool({
  host: config.db.host,
  user: config.db.user,
  database: config.db.database,
  password: config.db.password,
  port: config.db.port,
});

const checkConnection = async () => {
  try {
    await pool.query("SELECT 1");
    console.log("[DB] Kết nối PostgreSQL thành công!");
    return true;
  } catch (error) {
    console.error("[DB] Kết nối PostgreSQL thất bại:", error.message);
    return false;
  }
};

const transactionQuery = async (works) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await works(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackErr) {
      console.error("[Transaction] Rollback failed:", rollbackErr);
    }
    throw error;
  } finally {
    client.release();
  }
};

pool.on("connect", () => {
  console.log("[DB] Đã mở kết nối mới tới PostgreSQL");
});

pool.on("error", (err) => {
  console.error("[DB] Lỗi kết nối idle client trong pool:", err);
});

module.exports = {
  transactionQuery,
  pool,
  checkConnection,
};
