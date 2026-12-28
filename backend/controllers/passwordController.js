const crypto = require("crypto");
const { one, query, transaction } = require("../db");
const { addAttempt, clearAttempts } = require("../data/attempts");
const { checkPassword, endSessions, findLogin, hashPassword, newPassword } = require("../data/users");
const { sendEmail } = require("../email");
const { JWT_SECRET } = require("../middleware/auth");
const { httpError, text } = require("../utils/validate");
const { loginAttempts, passwordText, signedIn } = require("./authController");

// Applicants and companies only. The admin's password is ADMIN_PASSWORD on the server.

const CODE_MINUTES = 10;
const MAX_WRONG = 5;
const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const MAX_EMAILS_PER_HOUR = 5;

const emailText = (value) => text(value, "Email", { max: 191 }).toLowerCase();
const newCode = () => String(crypto.randomInt(100_000_000)).padStart(8, "0");
const hashCode = (userId, code) => crypto.createHmac("sha256", JWT_SECRET).update(`password ${userId} ${code}`).digest("hex");

const findAccount = async (email) => {
  const found = await findLogin(email);
  return found?.user.role === "admin" ? null : found?.user;
};

async function sendCode(email) {
  const user = await findAccount(email);
  if (!user) return;
  if ((await addAttempt(`reset-wait:${user._id}`, MINUTE)).hits > 1) return;
  if ((await addAttempt(`reset-emails:${user._id}`, HOUR)).hits > MAX_EMAILS_PER_HOUR) return;
  const code = newCode();
  await query("REPLACE INTO password_resets SET ?", [{ user_id: user._id, code_hash: hashCode(user._id, code), sent_at: new Date() }]);
  await sendEmail({
    to: user.email,
    subject: `${code} is your CareerLink password code`,
    text: `Your code to choose a new CareerLink password is ${code}\n\nIt works for ${CODE_MINUTES} minutes. Never give it to anyone.\n\nIf you did not ask for this, you can ignore this email. Your password stays the same.`,
  });
}

// Says the same, just as fast, whether or not the address has an account
const forgotPassword = async (req, res) => {
  const email = emailText(req.body?.email);
  if (!(await one("SELECT id FROM email_providers WHERE is_active = 1"))) {
    throw httpError(503, "Passwords cannot be reset right now, because this site cannot send emails yet. Try again later.");
  }
  res.status(202).json({ message: "If this address has an account, a code is on its way" });
  // The reason is for the admin, who also sees it on the Email page.
  sendCode(email).catch((error) => console.error("Password code not sent:", error.message));
};

// Saves the new password and ends every login of the account
async function setPassword(user, password) {
  const hash = await hashPassword(password);
  await transaction(async (query) => {
    await query("UPDATE users SET password = ? WHERE id = ?", [hash, user._id]);
    await query("DELETE FROM password_resets WHERE user_id = ?", [user._id]);
    await endSessions(query, user._id);
  });
  await clearAttempts(loginAttempts(user.email));
  sendEmail({
    to: user.email,
    subject: "Your CareerLink password was changed",
    text: "The password of your CareerLink account was just changed, and every other device was logged out.\n\nIf this was not you, choose Forgot password on the login page now.",
  }).catch((error) => console.error("Password notice not sent:", error.message));
}

const resetPassword = async (req, res) => {
  const body = req.body || {};
  const email = emailText(body.email);
  const code = text(body.code, "Code", { max: 12 }).replace(/\s/g, "");
  const password = newPassword(body.password, email);

  const wrong = httpError(400, "That code is not right or too old. Check the newest email, or ask for a new code.");
  const user = await findAccount(email);
  if (!user) throw wrong;
  // Counted before checking, so guesses sent at the same moment all count
  const { affectedRows } = await query(
    "UPDATE password_resets SET wrong_codes = wrong_codes + 1 WHERE user_id = ? AND wrong_codes < ? AND sent_at > ?",
    [user._id, MAX_WRONG, new Date(Date.now() - CODE_MINUTES * MINUTE)]
  );
  if (!affectedRows) throw wrong;
  const hash = hashCode(user._id, code);
  // Deleting it is the check: the same code sent twice at once works once
  const used = await query("DELETE FROM password_resets WHERE user_id = ? AND code_hash = ?", [user._id, hash]);
  if (!used.affectedRows) throw wrong;

  await setPassword(user, password);
  res.json({ message: "Password changed. Log in with the new one." });
};

const changePassword = async (req, res) => {
  const body = req.body || {};
  const { user } = req;
  const current = passwordText(body.current);
  const password = newPassword(body.password, user.email);

  const attempts = `password:${user._id}`;
  if ((await addAttempt(attempts, 15 * MINUTE)).hits > MAX_WRONG) throw httpError(429, "Too many wrong passwords. Try again in 15 minutes.");
  if (!(await checkPassword(current, (await findLogin(user.email)).hash))) throw httpError(400, "Your current password is not right");
  await clearAttempts(attempts);

  await setPassword(user, password);
  res.json(await signedIn("Password changed", user)); // a new login for this device
};

const endOtherSessions = async (req, res) => {
  await endSessions(query, req.user._id);
  res.json(await signedIn("Other devices are logged out", req.user));
};

module.exports = { forgotPassword, resetPassword, changePassword, endOtherSessions };
