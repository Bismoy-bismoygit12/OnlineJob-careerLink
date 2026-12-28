const express = require("express");
const router = express.Router();
const { authenticate, authorize } = require("../middleware/auth");
const { hourly } = require("../middleware/limit");
const { upload } = require("../utils/upload");
const {
  getProfile,
  updateProfile,
  uploadLogo,
  createJob,
  getMyJobs,
  updateJob,
  deleteJob,
  getJobApplications,
  getAllApplications,
  viewStudentResume,
  approveApplication,
  rejectApplication,
} = require("../controllers/companyController");
const { getVideoReady, saveInterview, cancelInterview } = require("../controllers/interviewController");

// All routes require authentication and company role
router.use(authenticate);
router.use(authorize("company"));

// Profile routes
router.get("/profile", getProfile);
router.put("/profile", updateProfile);
router.post("/profile/logo", hourly("upload", 40), upload("logo"), uploadLogo);

// Job routes
router.post("/jobs", hourly("post-job", 30), createJob);
router.get("/jobs", getMyJobs);
router.put("/jobs/:jobId", updateJob);
router.delete("/jobs/:jobId", deleteJob);

// Application routes
router.get("/jobs/:jobId/applications", getJobApplications);
router.get("/applications", getAllApplications);
router.get("/applications/students/:studentId/resume", viewStudentResume);
router.put("/applications/:applicationId/approve", approveApplication);
router.put("/applications/:applicationId/reject", rejectApplication);

// Interview routes
router.get("/video", getVideoReady);
// Each one sends an email
router.put("/applications/:applicationId/interview", hourly("interview", 60), saveInterview);
router.delete("/applications/:applicationId/interview", cancelInterview);

module.exports = router;

