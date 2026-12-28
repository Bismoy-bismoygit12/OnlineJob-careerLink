const express = require("express");
const router = express.Router();
const { authenticate, authorize } = require("../middleware/auth");
const { downloadDocument } = require("../controllers/documentController");

router.get("/:documentId", authenticate, authorize("student", "company"), downloadDocument);

module.exports = router;
