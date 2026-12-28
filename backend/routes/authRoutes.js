const express = require("express");
const { rateLimit } = require("express-rate-limit");
const router = express.Router();
const {
  register,
  login,
  adminLogin,
  forgotPassword,
} = require("../controllers/authController");

// Slows down password guessing
router.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: Number(process.env.AUTH_RATE_LIMIT) || 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many attempts. Try again in 15 minutes." },
  })
);

// Public routes
router.post("/register", register);
router.post("/login", login);
router.post("/admin/login", adminLogin);
router.post("/forgot-password", forgotPassword);

module.exports = router;

