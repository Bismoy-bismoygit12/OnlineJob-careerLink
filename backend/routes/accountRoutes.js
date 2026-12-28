const express = require("express");
const router = express.Router();
const { authenticate, authorize } = require("../middleware/auth");
const { changePassword, endOtherSessions } = require("../controllers/passwordController");

router.use(authenticate);
router.use(authorize("student", "company"));

router.put("/password", changePassword);
router.post("/end-other-sessions", endOtherSessions);

module.exports = router;
