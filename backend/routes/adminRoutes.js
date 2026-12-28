const express = require("express");
const router = express.Router();
const { authenticate, authorize } = require("../middleware/auth");
const {
  getAllStudents,
  getAllCompanies,
  approveCompany,
  rejectCompany,
  getStatistics,
  deleteUser,
} = require("../controllers/adminController");
const {
  getEmailSettings,
  addProvider,
  updateProvider,
  activateProvider,
  deleteProvider,
  testProvider,
} = require("../controllers/emailController");
const { getAiSettings, saveAiSettings, testAi, deleteAiSettings } = require("../controllers/aiController");
const { getVideoSettings, saveVideoSettings, testVideo, deleteVideoSettings } = require("../controllers/videoController");

// All routes require authentication and admin role
router.use(authenticate);
router.use(authorize("admin"));

// User management
router.get("/students", getAllStudents);
router.get("/companies", getAllCompanies);
router.put("/companies/:companyId/approve", approveCompany);
router.put("/companies/:companyId/reject", rejectCompany);
router.delete("/users/:userId", deleteUser);

// Statistics
router.get("/statistics", getStatistics);

// Email gateway
router.get("/email", getEmailSettings);
router.post("/email", addProvider);
router.put("/email/:providerId", updateProvider);
router.put("/email/:providerId/activate", activateProvider);
router.post("/email/:providerId/test", testProvider);
router.delete("/email/:providerId", deleteProvider);

// AI resume writer
router.get("/ai", getAiSettings);
router.put("/ai", saveAiSettings);
router.post("/ai/test", testAi);
router.delete("/ai", deleteAiSettings);

// Video calls
router.get("/video", getVideoSettings);
router.put("/video", saveVideoSettings);
router.post("/video/test", testVideo);
router.delete("/video", deleteVideoSettings);

module.exports = router;

