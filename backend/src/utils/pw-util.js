const bcrypt = require("bcrypt");
const crypto = require("crypto");
const { pw } = require("../config/env-config");

let cachedDummyHash = null;

async function hashPassword(plain) {
  return await bcrypt.hash(plain, pw.saltRounds);
}
// (async () => console.log(await hashPassword("ngocdeptrai")))();

async function genPassword() {
  const randomPassword = crypto.randomBytes(3).toString("hex");
  const hashedPassword = await hashPassword(randomPassword);
  return { plainPassword: randomPassword, hashedPassword };
}

async function verifyHashedPassword(plain, hashedToken) {
  if (!plain || !hashedToken) {
    return false;
  }
  return await bcrypt.compare(plain, hashedToken);
}

async function getDummyHash() {
  if (!cachedDummyHash) {
    const { hashedPassword } = await genPassword();
    cachedDummyHash = hashedPassword;
  }
  return cachedDummyHash;
}

async function verifyDummyPassword(plain) {
  try {
    const dummyHash = await getDummyHash();
    await bcrypt.compare(plain || "", dummyHash);
  } catch (err) {
    console.error("[verifyDummy] Error:", err);
  }

  return false;
}

module.exports = {
  hashPassword,
  genPassword,
  verifyHashedPassword,
  verifyDummyPassword,
};
