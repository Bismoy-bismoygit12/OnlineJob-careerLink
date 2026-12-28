const crypto = require("crypto");
const { httpError } = require("./validate");

// Encrypts provider keys before they go into the database. The key comes from JWT_SECRET,
// so a copy of the database alone does not reveal them. After JWT_SECRET changes they must be entered again.
function key() {
  if (!process.env.JWT_SECRET) throw httpError(400, "Set JWT_SECRET on the server before saving email keys");
  return Buffer.from(crypto.hkdfSync("sha256", process.env.JWT_SECRET, "", "careerlink email settings", 32));
}

function seal(value) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64");
}

// null when it was sealed with another JWT_SECRET
function open(sealed) {
  try {
    const bytes = Buffer.from(sealed, "base64");
    const decipher = crypto.createDecipheriv("aes-256-gcm", key(), bytes.subarray(0, 12), { authTagLength: 16 });
    decipher.setAuthTag(bytes.subarray(12, 28));
    return JSON.parse(Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString("utf8"));
  } catch {
    return null;
  }
}

module.exports = { seal, open };
