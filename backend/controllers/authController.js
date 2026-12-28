const jwt = require("jsonwebtoken");
const { checkPassword, findLogin } = require("../data/users");
const { JWT_SECRET } = require("../middleware/auth");
const { choice, httpError, text } = require("../utils/validate");

const signedIn = (message, { _id, email, role, isApproved }) => ({
  message,
  token: jwt.sign({ userId: _id }, JWT_SECRET, { expiresIn: "7d" }),
  user: { id: _id, email, role, isApproved },
});

const passwordText = (value) => {
  if (typeof value !== "string" || !value) throw httpError(400, "Password is required");
  return value;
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

// Not built yet.
const forgotPassword = (req, res) => {
  res.status(501).json({ message: "Password reset is not available yet" });
};

module.exports = { login, passwordText, signedIn, forgotPassword };
