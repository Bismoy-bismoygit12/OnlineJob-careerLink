const User = require("../models/User");

// Creates the admin from ADMIN_EMAIL / ADMIN_PASSWORD, or updates its password.
const ensureAdmin = async () => {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    console.warn("ADMIN_EMAIL / ADMIN_PASSWORD not set: admin login is disabled");
    return;
  }
  if (password.length < 10) {
    throw new Error("ADMIN_PASSWORD must be at least 10 characters");
  }

  const user = await User.findOne({ email });
  if (!user) {
    await User.create({ email, password, role: "admin", isApproved: true });
    return;
  }
  // Never promote an ordinary account: whoever registered it may hold a valid token.
  if (user.role !== "admin") {
    throw new Error("ADMIN_EMAIL already belongs to a student or company account");
  }
  if (!(await user.comparePassword(password))) {
    user.password = password;
    await user.save();
  }
};

module.exports = ensureAdmin;
