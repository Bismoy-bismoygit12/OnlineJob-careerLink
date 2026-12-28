const bcrypt = require("bcryptjs");
const { one } = require("../db");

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

// The only place a password hash leaves the database
const findLogin = async (email) => {
  const row = await one("SELECT * FROM users WHERE email = ?", [email]);
  return row && { user: toUser(row), hash: row.password };
};

const hashPassword = (password) => bcrypt.hash(password, 10);
const checkPassword = (password, hash) => bcrypt.compare(password, hash);

module.exports = { toUser, findUser, findLogin, hashPassword, checkPassword };
