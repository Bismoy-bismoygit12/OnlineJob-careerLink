const express = require("express");
const router = express.Router();
const { authenticate, authorize } = require("../middleware/auth");
const { downloadResume } = require("../controllers/resumeController");

router.get("/:studentId", authenticate, authorize("student", "company", "admin"), downloadResume);

module.exports = router;
