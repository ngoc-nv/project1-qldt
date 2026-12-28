const crypto = require("crypto");

async function hash(plain) {
  return crypto.createHash("sha256").update(plain).digest("hex");
}
// (async () => console.log(await hash("ngocdeptrai")))();
async function genRestoreToken() {
  const rawToken = crypto.randomBytes(3).toString("hex");
  const hashedToken = await hash(rawToken);
  return { rawToken, hashedToken };
}
async function verifyToken(plainToken, hashedToken) {
  if (!plainToken || !hashedToken) return false;

  const candidateHash = await hash(plainToken);
  const a = Buffer.from(candidateHash, "hex");
  const b = Buffer.from(hashedToken, "hex");

  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
// (async () =>
//   console.log(
//     await hash("cc8ef2"),
//     await verifyToken(
//       "cc8ef2",
//       "6af5e6ab9f18722e6ac2650cb7025c58885bc1fe0301ba2e43e9be3c4c0a06f3",
//     ),
//   ))();
module.exports = { hash, genRestoreToken, verifyToken };
