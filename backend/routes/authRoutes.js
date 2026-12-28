const express = require("express");
const { rateLimit } = require("express-rate-limit");
const router = express.Router();
const {
  login,
  forgotPassword,
} = require("../controllers/authController");
const { register, resendCode, verifyCode } = require("../controllers/signupController");
const { AttemptStore } = require("../data/attempts");
const { startLogin, finishLogin } = require("../controllers/adminLoginController");

// Slows down password guessing
router.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: Number(process.env.AUTH_RATE_LIMIT) || 30,
    standardHeaders: true,
    legacyHeaders: false,
    store: new AttemptStore(),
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

module.exports = router;

