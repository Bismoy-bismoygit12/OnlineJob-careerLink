const crypto = require("crypto");
const { addAttempt, clearAttempts } = require("../data/attempts");
const { checkPassword, findLogin } = require("../data/users");
const { makeToken } = require("../middleware/auth");
const { choice, httpError, text } = require("../utils/validate");

const signedIn = async (message, { _id, email, role, isApproved }) => ({
  message,
  token: await makeToken(_id),
  user: { id: _id, email, role, isApproved },
});

const passwordText = (value) => {
  if (typeof value !== "string" || !value) throw httpError(400, "Password is required");
  return value;
};

// Guesses at one account are counted together, wherever they come from. An address without an
// account is counted too, so this does not tell which ones exist.
const MAX_WRONG = 10;
const LOCK_MS = 15 * 60 * 1000;
const loginAttempts = (email) => `login:${crypto.createHash("sha256").update(email).digest("hex")}`;

// The account when the password is right, otherwise an error
async function checkLogin(email, password, accepts) {
  const attempts = loginAttempts(email);
  // Counted before checking, so guesses sent at the same moment all count
  if ((await addAttempt(attempts, LOCK_MS)).hits > MAX_WRONG) {
    throw httpError(429, "Too many wrong passwords for this account. Try again in 15 minutes.");
  }
  const found = await findLogin(email);
  const allowed = found && accepts(found.user);
  if (!(await checkPassword(password, allowed ? found.hash : null))) throw httpError(401, "Invalid credentials");
  await clearAttempts(attempts);
  return found.user;
}

const login = async (req, res) => {
  const body = req.body || {};
  const email = text(body.email, "Email").toLowerCase();
  const password = passwordText(body.password);
  const role = choice(body.role, "Role", ["student", "company"]);

  const user = await checkLogin(email, password, (user) => user.role !== "admin");
  if (user.role !== role) throw httpError(401, "Invalid role selection");
  if (!user.isActive) throw httpError(401, "Account is deactivated");
  if (role === "company" && !user.isApproved) throw httpError(403, "Company account pending approval");
  res.json(await signedIn("Login successful", user));
};

module.exports = { login, checkLogin, loginAttempts, passwordText, signedIn };
