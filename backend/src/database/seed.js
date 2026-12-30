const { transactionQuery } = require("../config/db-config");
const { hashPassword } = require("../../src/utils/pw-util");

const SEED_STATEMENTS = `
  INSERT INTO accounts (id, password, role, email)
  VALUES ('AD100', $1, 'ADMIN', '...')
  ON CONFLICT (id) DO NOTHING;
`;

/**
 * Seed dữ liệu tài khoản quản trị mặc định.
 */
async function seedDatabase() {
  try {
    console.log("[seed] Starting seed database ...");
    const pw = await hashPassword("1");

    await transactionQuery(async (client) => {
      await client.query(SEED_STATEMENTS, [pw]);
    });

    console.log("[seed] Database seed completed successfully.");
  } catch (error) {
    console.error("[seed] Seed failed:", error);
    process.exitCode = 1;
  }
}

seedDatabase();
