const bcrypt = require("bcryptjs");
const { one } = require("../db");
const { httpError } = require("../utils/validate");

// Never includes the password
const toUser = (row) => ({
  _id: String(row.id),
  email: row.email,
  role: row.role,
  isActive: Boolean(row.is_active),
  isApproved: Boolean(row.is_approved),
  createdAt: row.created_at,
});

const findUser = async (id) => {
  const row = await one("SELECT * FROM users WHERE id = ?", [id]);
  return row && toUser(row);
};

// Goes into every login token, see middleware/auth.js
const sessionVersion = async (userId) =>
  (await one("SELECT version FROM user_sessions WHERE user_id = ?", [userId]))?.version ?? 0;

// Ends every login of this account. Pass the query function to use.
const endSessions = (query, userId) =>
  query("INSERT INTO user_sessions (user_id, version) VALUES (?, 1) ON DUPLICATE KEY UPDATE version = version + 1", [userId]);

// The only place a password hash leaves the database
const findLogin = async (email) => {
  const row = await one("SELECT * FROM users WHERE email = ?", [email]);
  return row && { user: toUser(row), hash: row.password };
};

const hashPassword = (password) => bcrypt.hash(password, 10);

// Without a hash (no such account) it takes as long as with one, so the time does not tell who has an account.
let nobody;
const checkPassword = async (password, hash) => {
  nobody ??= hashPassword("nobody");
  const right = await bcrypt.compare(password, hash ?? (await nobody));
  return Boolean(hash) && right;
};

const COMMON = new Set([
  "password", "password1", "password12", "password123", "passw0rd", "12345678", "123456789", "1234567890", "0123456789",
  "87654321", "987654321", "0987654321", "11223344", "12341234", "123123123", "qwertyui", "qwerty123", "qwertyuiop", "1q2w3e4r",
  "iloveyou", "abcd1234", "abc12345", "a1234567", "bangladesh", "bangladesh1", "careerlink", "careerlink1", "careerlink123",
]);

// For a password someone is choosing now. Ones chosen earlier keep working.
function newPassword(value, email) {
  if (typeof value !== "string" || value.length < 8) throw httpError(400, "Password must be at least 8 characters");
  // bcrypt ignores everything after 72 bytes
  if (Buffer.byteLength(value) > 72) throw httpError(400, "Password is too long");
  const plain = value.toLowerCase();
  if (COMMON.has(plain) || /^(.)\1+$/.test(plain) || plain === email || plain === email.split("@")[0]) {
    throw httpError(400, "That password is too easy to guess. Choose another one.");
  }
  return value;
}

module.exports = { toUser, findUser, findLogin, hashPassword, checkPassword, newPassword, sessionVersion, endSessions };
