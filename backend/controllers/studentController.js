const { one, query, transaction } = require("../db");
const { DEGREES, JOB_TYPES, SKILLS } = require("../constants");
const { findApplications } = require("../data/applications");
const { shareDocuments } = require("../data/documents");
const { findJobs, OPEN_JOB } = require("../data/jobs");
const { toNotification } = require("../data/notifications");
const { ownProfile } = require("../data/students");
const { removeFile } = require("../utils/files");
const { choice, date, httpError, id, number, text } = require("../utils/validate");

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
  const profile = await ownProfile(req);
  const imageUrl = req.savedFile;
  await query("UPDATE student_profiles SET profile_image = ? WHERE id = ?", [imageUrl, profile._id]);
  await removeFile(profile.personalDetails.profileImage);
  res.json({ message: "Profile image uploaded", imageUrl });
};

// Education, skills and experience work the same way: a table and a check that returns its columns.
// `check` may refuse a value because of the other entries.
const MAX_ITEMS = 50;
const profileList = ({ key, table, label, columns, check }) => {
  const own = async (req) => {
    const profile = await ownProfile(req);
    const item = profile[key].find((entry) => entry._id === req.params.itemId);
    if (!item) throw httpError(404, `${label} not found`);
    return { item, others: profile[key].filter((entry) => entry !== item) };
  };
  const answer = async (req, res, word) => res.json({ message: `${label} ${word}`, profile: await ownProfile(req) });

  return {
    add: async (req, res) => {
      const values = columns(req.body || {});
      const profile = await ownProfile(req);
      if (profile[key].length >= MAX_ITEMS) throw httpError(400, `You can add up to ${MAX_ITEMS} of these`);
      check?.(values, profile[key]);
      await query("INSERT INTO ?? SET ?", [table, { ...values, student_id: profile._id }]);
      await answer(req, res, "added");
    },
    update: async (req, res) => {
      const { item, others } = await own(req);
      const values = columns({ ...item, ...req.body });
      check?.(values, others);
      await query("UPDATE ?? SET ? WHERE id = ?", [table, values, item._id]);
      await answer(req, res, "updated");
    },
    remove: async (req, res) => {
      const { item } = await own(req);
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
  check: ({ skill }, others) => {
    if (others.some((s) => s.skill === skill)) throw httpError(400, `${skill} is already on your profile. Edit that one instead.`);
  },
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

const browseJobs = async (req, res) => {
  const { jobType } = req.query;
  if (!jobType) return res.json(await findJobs(OPEN_JOB));
  res.json(await findJobs(`${OPEN_JOB} AND j.job_type = ?`, [choice(jobType, "Job type", JOB_TYPES)]));
};

const applyForJob = async (req, res) => {
  const [job] = await findJobs(`${OPEN_JOB} AND j.id = ?`, [id(req.params.jobId)]);
  if (!job) throw httpError(404, "Job not found");
  const profile = await ownProfile(req);
  try {
    const applicationId = await transaction(async (query) => {
      const { insertId } = await query("INSERT INTO applications (job_id, student_id, applied_at) VALUES (?, ?, ?)", [
        job._id,
        profile._id,
        new Date(),
      ]);
      await shareDocuments(query, insertId, profile._id, req.body?.documents);
      return insertId;
    });
    const [application] = await findApplications("a.id = ?", [applicationId]);
    res.json({ message: "Application submitted", application });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") throw httpError(400, "Already applied for this job");
    throw error;
  }
};

// Replaces the documents the company sees with this application; an empty list stops sharing
const updateSharedDocuments = async (req, res) => {
  const profile = await ownProfile(req);
  const [application] = await findApplications("a.id = ? AND a.student_id = ?", [id(req.params.applicationId), profile._id]);
  if (!application) throw httpError(404, "Application not found");
  await transaction((query) => shareDocuments(query, application._id, profile._id, req.body?.documents));
  res.json({ message: "Shared documents updated" });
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
  browseJobs,
  applyForJob,
  updateSharedDocuments,
  getAppliedJobs,
  getNotifications,
  markNotificationRead,
};
