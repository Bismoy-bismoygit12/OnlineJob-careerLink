const StudentProfile = require("../models/StudentProfile");
const { filePath } = require("../utils/upload");
const { hasAppliedTo } = require("../utils/access");

// A resume is visible to its owner, to companies the student applied to, and to admins.
const downloadResume = async (req, res) => {
  try {
    const profile = await StudentProfile.findById(req.params.studentId);
    if (!profile || !profile.resume.uploaded) {
      return res.status(404).json({ message: "Resume not found" });
    }

    const { role, _id } = req.user;
    const allowed =
      role === "admin" ||
      (role === "student" && profile.userId.equals(_id)) ||
      (role === "company" && (await hasAppliedTo(_id, profile._id)));
    if (!allowed) return res.status(403).json({ message: "Access denied" });

    res.type("application/pdf");
    res.sendFile(filePath(profile.resume.uploaded), (error) => {
      if (error && !res.headersSent) res.status(404).json({ message: "Resume not found" });
    });
  } catch (error) {
    console.error("Download resume error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = { downloadResume };
