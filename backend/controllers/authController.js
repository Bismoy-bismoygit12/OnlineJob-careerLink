const jwt = require("jsonwebtoken");
const { transaction } = require("../db");
const { checkPassword, findLogin, hashPassword } = require("../data/users");
const { JWT_SECRET } = require("../middleware/auth");
const { choice, email: checkEmail, httpError, text } = require("../utils/validate");

const signedIn = (message, { _id, email, role, isApproved }) => ({
  message,
  token: jwt.sign({ userId: _id }, JWT_SECRET, { expiresIn: "7d" }),
  user: { id: _id, email, role, isApproved },
});

const passwordText = (value) => {
  if (typeof value !== "string" || !value) throw httpError(400, "Password is required");
  return value;
};

const register = async (req, res) => {
  const body = req.body || {};
  const email = checkEmail(body.email);
  const password = passwordText(body.password);
  if (password.length < 6) throw httpError(400, "Password must be at least 6 characters");
  const role = choice(body.role, "Role", ["student", "company"]);
  const companyName = role === "company" ? text(body.companyName, "Company name") : null;
  const isApproved = role === "student"; // companies wait for an admin

  const hash = await hashPassword(password);
  try {
    const id = await transaction(async (query) => {
      const { insertId } = await query(
        "INSERT INTO users (email, password, role, is_approved, created_at) VALUES (?, ?, ?, ?, ?)",
        [email, hash, role, isApproved, new Date()]
      );
      if (role === "student") await query("INSERT INTO student_profiles (user_id) VALUES (?)", [insertId]);
      else await query("INSERT INTO company_profiles (user_id, company_name, description) VALUES (?, ?, '')", [insertId, companyName]);
      return String(insertId);
    });
    res.status(201).json(signedIn("Registration successful", { _id: id, email, role, isApproved }));
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") throw httpError(400, "User already exists");
    throw error;
  }
};

const login = async (req, res) => {
  const body = req.body || {};
  const email = text(body.email, "Email").toLowerCase();
  const password = passwordText(body.password);
  const role = choice(body.role, "Role", ["student", "company"]);

  const found = await findLogin(email);
  if (!found || found.user.role === "admin" || !(await checkPassword(password, found.hash))) {
    throw httpError(401, "Invalid credentials");
  }
  const { user } = found;
  if (user.role !== role) throw httpError(401, "Invalid role selection");
  if (!user.isActive) throw httpError(401, "Account is deactivated");
  if (role === "company" && !user.isApproved) throw httpError(403, "Company account pending approval");
  res.json(signedIn("Login successful", user));
};

// Only the account set in ADMIN_EMAIL
const adminLogin = async (req, res) => {
  const body = req.body || {};
  const email = text(body.email, "Email").toLowerCase();
  const password = passwordText(body.password);

  const found = email === process.env.ADMIN_EMAIL?.trim().toLowerCase() ? await findLogin(email) : null;
  if (!found || found.user.role !== "admin" || !found.user.isActive || !(await checkPassword(password, found.hash))) {
    throw httpError(401, "Invalid credentials");
  }
  res.json(signedIn("Admin login successful", found.user));
};

// Password reset needs an email service, which is not set up yet.
const forgotPassword = (req, res) => {
  res.status(501).json({ message: "Password reset is not available yet" });
};

module.exports = { register, login, adminLogin, forgotPassword };
