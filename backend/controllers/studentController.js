const { one, query } = require("../db");
const { DEGREES, JOB_TYPES, SKILLS } = require("../constants");
const { findApplications } = require("../data/applications");
const { findJobs } = require("../data/jobs");
const { toNotification } = require("../data/notifications");
const { findStudentByUser } = require("../data/students");
const { removeFile } = require("../utils/upload");
const { choice, date, httpError, id, number, text } = require("../utils/validate");

const ownProfile = async (req) => {
  const profile = await findStudentByUser(req.user._id);
  if (!profile) throw httpError(404, "Profile not found");
  return profile;
};

const getProfile = async (req, res) => res.json(await ownProfile(req));

const updatePersonalDetails = async (req, res) => {
  const profile = await ownProfile(req);
  const details = { ...profile.personalDetails, ...req.body };
  await query("UPDATE student_profiles SET first_name = ?, last_name = ?, phone = ?, address = ? WHERE id = ?", [
    text(details.firstName, "First name", { optional: true, max: 100 }),
    text(details.lastName, "Last name", { optional: true, max: 100 }),
    text(details.phone, "Phone", { optional: true, max: 50 }),
    text(details.address, "Address", { optional: true }),
    profile._id,
  ]);
  res.json({ message: "Personal details updated", profile: await ownProfile(req) });
};

const uploadProfileImage = async (req, res) => {
  if (!req.file) throw httpError(400, "No file uploaded");
  const profile = await ownProfile(req);
  const imageUrl = `/uploads/profiles/${req.file.filename}`;
  await query("UPDATE student_profiles SET profile_image = ? WHERE id = ?", [imageUrl, profile._id]);
  removeFile(profile.personalDetails.profileImage);
  res.json({ message: "Profile image uploaded", imageUrl });
};

// Education, skills and experience work the same way: a table and a check that returns its columns.
const profileList = ({ key, table, label, columns }) => {
  const own = async (req) => {
    const profile = await ownProfile(req);
    const item = profile[key].find((entry) => entry._id === req.params.itemId);
    if (!item) throw httpError(404, `${label} not found`);
    return item;
  };
  const answer = async (req, res, word) => res.json({ message: `${label} ${word}`, profile: await ownProfile(req) });

  return {
    add: async (req, res) => {
      const values = columns(req.body || {});
      const profile = await ownProfile(req);
      await query("INSERT INTO ?? SET ?", [table, { ...values, student_id: profile._id }]);
      await answer(req, res, "added");
    },
    update: async (req, res) => {
      const item = await own(req);
      await query("UPDATE ?? SET ? WHERE id = ?", [table, columns({ ...item, ...req.body }), item._id]);
      await answer(req, res, "updated");
    },
    remove: async (req, res) => {
      const item = await own(req);
      await query("DELETE FROM ?? WHERE id = ?", [table, item._id]);
      await answer(req, res, "deleted");
    },
  };
};

const education = profileList({
  key: "education",
  table: "student_education",
  label: "Education",
  columns: (body) => ({
    institute: text(body.institute, "Institute"),
    degree: choice(body.degree, "Degree", DEGREES),
    cgpa: number(body.cgpa, "CGPA", { min: 0, max: 10 }),
    passing_year: number(body.passingYear, "Passing year", { min: 1900, max: new Date().getFullYear() + 10, whole: true }),
  }),
});

const skills = profileList({
  key: "skills",
  table: "student_skills",
  label: "Skill",
  columns: (body) => ({
    skill: choice(body.skill, "Skill", SKILLS),
    years_of_experience: number(body.yearsOfExperience, "Years of experience", { min: 0, max: 80 }),
    related_projects: text(body.relatedProjects, "Projects", { optional: true, max: 5000 }),
  }),
});

const experience = profileList({
  key: "experience",
  table: "student_experience",
  label: "Experience",
  columns: (body) => {
    const start = date(body.startDate, "Start date");
    const end = date(body.endDate, "End date");
    if (end < start) throw httpError(400, "End date must be after the start date");
    return {
      company_name: text(body.companyName, "Company"),
      role: text(body.role, "Role"),
      position: text(body.position, "Position"),
      start_date: start,
      end_date: end,
    };
  },
});

const uploadResume = async (req, res) => {
  if (!req.file) throw httpError(400, "No file uploaded");
  const profile = await ownProfile(req);
  const resumeUrl = `/uploads/resumes/${req.file.filename}`;
  await query("UPDATE student_profiles SET resume_uploaded = ? WHERE id = ?", [resumeUrl, profile._id]);
  removeFile(profile.resume.uploaded);
  res.json({ message: "Resume uploaded", resumeUrl });
};

// A plain text resume from the profile
const generateResume = async (req, res) => {
  const profile = await ownProfile(req);
  const { firstName, lastName, phone, address } = profile.personalDetails;
  const name = [firstName, lastName].filter(Boolean).join(" ");
  const section = (title, lines) => (lines.length ? `\n${title}\n${"-".repeat(title.length)}\n${lines.join("\n")}\n` : "");

  const resume =
    [
      "RESUME",
      "===================",
      `Email: ${req.user.email}`,
      name && `Name: ${name}`,
      phone && `Phone: ${phone}`,
      address && `Address: ${address}`,
    ]
      .filter(Boolean)
      .join("\n") +
    "\n" +
    section("EDUCATION", profile.education.map((e) => `${e.degree} - ${e.institute}\nCGPA: ${e.cgpa}, Passing Year: ${e.passingYear}`)) +
    section(
      "SKILLS",
      profile.skills.map((s) => `${s.skill} - ${s.yearsOfExperience} years${s.relatedProjects ? `\n  Projects: ${s.relatedProjects}` : ""}`)
    ) +
    section("EXPERIENCE", profile.experience.map((e) => `${e.position} at ${e.companyName}\nRole: ${e.role}\nDuration: ${e.startDate} to ${e.endDate}`));

  await query("UPDATE student_profiles SET resume_generated = ? WHERE id = ?", [resume, profile._id]);
  res.json({ message: "Resume generated", resume });
};

const browseJobs = async (req, res) => {
  const { jobType } = req.query;
  if (!jobType) return res.json(await findJobs("j.is_active = 1"));
  res.json(await findJobs("j.is_active = 1 AND j.job_type = ?", [choice(jobType, "Job type", JOB_TYPES)]));
};

const applyForJob = async (req, res) => {
  const [job] = await findJobs("j.id = ? AND j.is_active = 1", [id(req.params.jobId)]);
  if (!job) throw httpError(404, "Job not found");
  const profile = await ownProfile(req);
  try {
    const { insertId } = await query("INSERT INTO applications (job_id, student_id, applied_at) VALUES (?, ?, ?)", [
      job._id,
      profile._id,
      new Date(),
    ]);
    const [application] = await findApplications("a.id = ?", [insertId]);
    res.json({ message: "Application submitted", application });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") throw httpError(400, "Already applied for this job");
    throw error;
  }
};

const getAppliedJobs = async (req, res) => {
  const profile = await ownProfile(req);
  const applications = await findApplications("a.student_id = ?", [profile._id]);
  res.json({ totalApplications: applications.length, applications });
};

const getNotifications = async (req, res) => {
  const rows = await query("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 50", [req.user._id]);
  res.json(rows.map(toNotification));
};

const markNotificationRead = async (req, res) => {
  const row = await one("SELECT * FROM notifications WHERE id = ? AND user_id = ?", [id(req.params.notificationId), req.user._id]);
  if (!row) throw httpError(404, "Notification not found");
  await query("UPDATE notifications SET is_read = 1 WHERE id = ?", [row.id]);
  res.json({ message: "Notification marked as read", notification: toNotification({ ...row, is_read: 1 }) });
};

module.exports = {
  getProfile,
  updatePersonalDetails,
  uploadProfileImage,
  education,
  skills,
  experience,
  uploadResume,
  generateResume,
  browseJobs,
  applyForJob,
  getAppliedJobs,
  getNotifications,
  markNotificationRead,
};
