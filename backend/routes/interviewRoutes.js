const express = require("express");
const router = express.Router();
const { authenticate, authorize } = require("../middleware/auth");
const { getCall, joinCall } = require("../controllers/interviewController");

// The applicant and the company open the same call
router.use(authenticate);
router.use(authorize("student", "company"));

router.get("/:applicationId", getCall);
router.post("/:applicationId/join", joinCall);

module.exports = router;
