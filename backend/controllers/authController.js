const User = require("../models/User");
const StudentProfile = require("../models/StudentProfile");
const CompanyProfile = require("../models/CompanyProfile");
const jwt = require("jsonwebtoken");
const { JWT_SECRET } = require("../middleware/auth");

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: "7d" });
};

// Rejects objects such as { $gt: "" } that would otherwise reach the database query
const isText = (...values) => values.every((v) => typeof v === "string" && v.length > 0);

// Register
const register = async (req, res) => {
  try {
    const { email, password, role, companyName } = req.body || {};

    // Validation
    if (!isText(email, password, role)) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (!["student", "company"].includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }

    if (role === "company" && !(isText(companyName) && companyName.trim())) {
      return res.status(400).json({ message: "Company name is required" });
    }

    // Check if user exists
    const existingUser = await User.findOne({ email: email.trim().toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    // Create user
    const user = new User({
      email,
      password,
      role,
      isApproved: role === "student", // Students auto-approved, companies need admin approval
    });

    await user.save();

    // Create profile based on role
    if (role === "student") {
      const studentProfile = new StudentProfile({ userId: user._id });
      await studentProfile.save();
    } else if (role === "company") {
      const companyProfile = new CompanyProfile({
        userId: user._id,
        companyName,
      });
      await companyProfile.save();
    }

    // Generate token
    const token = generateToken(user._id);

    res.status(201).json({
      message: "Registration successful",
      token,
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
        isApproved: user.isApproved,
      },
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const [first] = Object.values(error.errors);
      return res.status(400).json({ message: first.message });
    }
    console.error("Register error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Login
const login = async (req, res) => {
  try {
    const { email, password, role } = req.body || {};

    if (!isText(email, password, role)) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // Find user
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user || user.role === "admin") {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Check role match
    if (user.role !== role) {
      return res.status(401).json({ message: "Invalid role selection" });
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({ message: "Account is deactivated" });
    }

    // For companies, check approval
    if (user.role === "company" && !user.isApproved) {
      return res.status(403).json({ message: "Company account pending approval" });
    }

    // Generate token
    const token = generateToken(user._id);

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
        isApproved: user.isApproved,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Admin login: only the account set in ADMIN_EMAIL
const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!isText(email, password)) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const normalized = email.trim().toLowerCase();
    const user =
      adminEmail && normalized === adminEmail
        ? await User.findOne({ email: normalized, role: "admin", isActive: true })
        : null;

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    res.json({
      message: "Admin login successful",
      token: generateToken(user._id),
      user: { id: user._id, email: user.email, role: user.role, isApproved: user.isApproved },
    });
  } catch (error) {
    console.error("Admin login error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Password reset needs an email service, which is not set up yet.
const forgotPassword = (req, res) => {
  res.status(501).json({ message: "Password reset is not available yet" });
};

module.exports = {
  register,
  login,
  adminLogin,
  forgotPassword,
};

