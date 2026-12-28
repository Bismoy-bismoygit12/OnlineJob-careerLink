const crypto = require("crypto");
const express = require("express");
const { ipKeyGenerator, rateLimit } = require("express-rate-limit");
const router = express.Router();
const { login } = require("../controllers/authController");
const { forgotPassword, resetPassword } = require("../controllers/passwordController");
const { register, resendCode, verifyCode } = require("../controllers/signupController");
const { AttemptStore } = require("../data/attempts");
const { startLogin, finishLogin } = require("../controllers/adminLoginController");

const hash = (value) => crypto.createHash("sha256").update(value).digest("hex");

// Slows down password guessing
router.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: Number(process.env.AUTH_RATE_LIMIT) || 30,
    standardHeaders: true,
    legacyHeaders: false,
    store: new AttemptStore(),
    // Some hosts (cPanel) may not pass the visitor's address on. Then each account is counted instead.
    keyGenerator: (req) => (req.ip ? ipKeyGenerator(req.ip) : `account:${hash(String(req.body?.email ?? req.body?.ticket).toLowerCase())}`),
    message: { message: "Too many attempts. Try again in 15 minutes." },
  })
);

// Public routes
router.post("/register", register);
router.post("/register/resend", resendCode);
router.post("/register/verify", verifyCode);
router.post("/login", login);
router.post("/admin/login", startLogin);
router.post("/admin/verify", finishLogin);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

module.exports = router;

