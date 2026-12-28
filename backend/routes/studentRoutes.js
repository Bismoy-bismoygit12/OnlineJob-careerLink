const express = require("express");
const router = express.Router();
const { authenticate, authorize } = require("../middleware/auth");
const { upload } = require("../utils/upload");
const {
  getProfile,
  updatePersonalDetails,
  uploadProfileImage,
  education,
  skills,
  experience,
  browseJobs,
  applyForJob,
  updateSharedDocuments,
  getAppliedJobs,
  getNotifications,
  markNotificationRead,
} = require("../controllers/studentController");
const { uploadResume, getDraft, saveDraft, writeDraft, previewPdf, usePdf } = require("../controllers/resumeController");
const { getDocuments, checkDocument, addDocument, deleteDocument } = require("../controllers/documentController");

// All routes require authentication and student role
router.use(authenticate);
router.use(authorize("student"));

// Profile routes
router.get("/profile", getProfile);
router.put("/profile/personal-details", updatePersonalDetails);
router.post("/profile/image", upload("profileImage"), uploadProfileImage);

// Education routes
router.post("/education", education.add);
router.put("/education/:itemId", education.update);
router.delete("/education/:itemId", education.remove);

// Skills routes
router.post("/skills", skills.add);
router.put("/skills/:itemId", skills.update);
router.delete("/skills/:itemId", skills.remove);

// Experience routes
router.post("/experience", experience.add);
router.put("/experience/:itemId", experience.update);
router.delete("/experience/:itemId", experience.remove);

// Resume routes
router.post("/resume/upload", upload("resume"), uploadResume);
router.get("/resume", getDraft);
router.put("/resume", saveDraft);
router.post("/resume/ai", writeDraft);
router.get("/resume/pdf", previewPdf);
router.post("/resume/use", usePdf);

// Documents routes
router.get("/documents", getDocuments);
router.post("/documents", upload("document", checkDocument), addDocument);
router.delete("/documents/:documentId", deleteDocument);

// Jobs routes
router.get("/jobs", browseJobs);
router.post("/jobs/:jobId/apply", applyForJob);
router.get("/jobs/applied", getAppliedJobs);
router.put("/applications/:applicationId/documents", updateSharedDocuments);

// Notifications routes
router.get("/notifications", getNotifications);
router.put("/notifications/:notificationId/read", markNotificationRead);

module.exports = router;

