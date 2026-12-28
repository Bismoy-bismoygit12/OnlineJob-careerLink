const { hasAppliedTo } = require("../data/companies");
const { findStudent } = require("../data/students");
const { filePath } = require("../utils/upload");
const { httpError, id } = require("../utils/validate");

// A resume is visible to its owner, to companies the student applied to, and to admins.
const downloadResume = async (req, res) => {
  const profile = await findStudent(id(req.params.studentId));
  if (!profile?.resume.uploaded) throw httpError(404, "Resume not found");

  const { role, _id } = req.user;
  const allowed =
    role === "admin" ||
    (role === "student" && profile.userId === _id) ||
    (role === "company" && (await hasAppliedTo(_id, profile._id)));
  if (!allowed) throw httpError(403, "Access denied");

  res.type("application/pdf").set("Cache-Control", "private, no-store");
  res.sendFile(filePath(profile.resume.uploaded), (error) => {
    if (error && !res.headersSent) res.status(404).json({ message: "Resume not found" });
  });
};

module.exports = { downloadResume };
