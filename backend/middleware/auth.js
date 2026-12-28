const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { findUser, sessionVersion } = require("../data/users");
const { id } = require("../utils/validate");

// Without JWT_SECRET a random one is used, so everyone is signed out on each restart.
if (!process.env.JWT_SECRET) {
  console.warn("JWT_SECRET not set: using a temporary one");
}
if (process.env.JWT_SECRET?.length < 32) {
  console.warn("JWT_SECRET is short: use a random text of at least 50 characters");
}
const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(48).toString("hex");

// A login. It ends by itself after `expiresIn`, or earlier through endSessions.
const makeToken = async (userId, { claims, expiresIn = "7d" } = {}) =>
  jwt.sign({ userId, v: await sessionVersion(userId), ...claims }, JWT_SECRET, { expiresIn });

// Verify JWT token
const authenticate = async (req, res, next) => {
  const token = req.header("Authorization")?.replace("Bearer ", "");
  if (!token) {
    return res.status(401).json({ message: "No token, authorization denied" });
  }

  let claims;
  try {
    claims = jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    return res.status(401).json({ message: "Token is not valid" });
  }

  const user = await findUser(id(claims.userId));
  // Admin tokens only count when an authenticator code was given for them.
  if (!user?.isActive || (user.role === "admin" && !claims.otp)) {
    return res.status(401).json({ message: "Invalid or inactive token" });
  }
  // Logins from before versions existed have none and count as 0
  if ((claims.v ?? 0) !== (await sessionVersion(user._id))) {
    return res.status(401).json({ message: "You were logged out. Log in again." });
  }
  req.user = user;
  next();
};

// Role-based authorization
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: "Access denied. Insufficient permissions." });
    }

    // For company role, check if approved
    if (req.user.role === "company" && !req.user.isApproved) {
      return res.status(403).json({ message: "Company account pending approval" });
    }

    next();
  };
};

module.exports = { authenticate, authorize, makeToken, JWT_SECRET };

