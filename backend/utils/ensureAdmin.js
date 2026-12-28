const { query, transaction } = require("../db");
const { checkPassword, endSessions, findLogin, hashPassword } = require("../data/users");
const validate = require("./validate");

// Creates the admin from ADMIN_EMAIL / ADMIN_PASSWORD, or updates its password.
const ensureAdmin = async () => {
  const password = process.env.ADMIN_PASSWORD;
  if (!process.env.ADMIN_EMAIL || !password) {
    console.warn("ADMIN_EMAIL / ADMIN_PASSWORD not set: admin login is disabled");
    return;
  }
  const email = validate.email(process.env.ADMIN_EMAIL);
  // ALLOW_SHORT_ADMIN_PASSWORD is for a copy on your own computer. Never set it on the live site.
  if (password.length < 10 && process.env.ALLOW_SHORT_ADMIN_PASSWORD !== "true") throw new Error("ADMIN_PASSWORD must be at least 10 characters");

  // Only the account in ADMIN_EMAIL is an admin; one set earlier loses its access.
  await query("UPDATE users SET is_active = (email = ?) WHERE role = 'admin'", [email]);

  const found = await findLogin(email);
  if (!found) {
    await query("INSERT INTO users (email, password, role, is_approved, created_at) VALUES (?, ?, 'admin', 1, ?)", [
      email,
      await hashPassword(password),
      new Date(),
    ]);
    return;
  }
  // Never promote an ordinary account: whoever registered it may hold a valid token.
  if (found.user.role !== "admin") {
    throw new Error("ADMIN_EMAIL already belongs to an applicant or company account");
  }
  if (!(await checkPassword(password, found.hash))) {
    const hash = await hashPassword(password);
    await transaction(async (query) => {
      await query("UPDATE users SET password = ? WHERE id = ?", [hash, found.user._id]);
      await endSessions(query, found.user._id);
    });
  }
};

module.exports = ensureAdmin;
