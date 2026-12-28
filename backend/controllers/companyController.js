const { query, transaction } = require("../db");
const { SKILLS, JOB_TYPES } = require("../constants");
const { findApplications } = require("../data/applications");
const { findCompanyByUser, hasAppliedTo } = require("../data/companies");
const { findJobs } = require("../data/jobs");
const { notify } = require("../data/notifications");
const { findStudent, findStudents } = require("../data/students");
const { findUser } = require("../data/users");
const { emailCancelled, isAhead } = require("../email/interviews");
const { removeFile } = require("../utils/files");
const { choice, choices, httpError, id, number, text } = require("../utils/validate");

const ownCompany = async (req) => {
  const company = await findCompanyByUser(req.user._id);
  if (!company) throw httpError(404, "Company profile not found");
  return company;
};

const ownJob = async (req) => {
  const [job] = await findJobs("j.id = ? AND c.user_id = ?", [id(req.params.jobId), req.user._id]);
  if (!job) throw httpError(404, "Job not found");
  return job;
};

const getProfile = async (req, res) => res.json(await ownCompany(req));

const updateProfile = async (req, res) => {
  const company = await ownCompany(req);
  const { companyName, address, description } = { ...company, ...req.body };
  await query("UPDATE company_profiles SET company_name = ?, address = ?, description = ? WHERE id = ?", [
    text(companyName, "Company name"),
    text(address, "Address", { optional: true }),
    text(description, "Description", { optional: true, max: 10000 }),
    company._id,
  ]);
  res.json({ message: "Profile updated", profile: await ownCompany(req) });
};

const uploadLogo = async (req, res) => {
  const company = await ownCompany(req);
  const logo = req.savedFile;
  await query("UPDATE company_profiles SET logo = ? WHERE id = ?", [logo, company._id]);
  await removeFile(company.logo);
  res.json({ message: "Logo uploaded", logoUrl: logo });
};

const jobValues = (body) => ({
  columns: {
    title: text(body.title, "Job title"),
    description: text(body.description, "Description", { max: 10000 }),
    salary: text(body.salary, "Salary", { max: 100 }),
    position: text(body.position, "Position"),
    job_type: choice(body.jobType, "Job type", JOB_TYPES),
    experience_required: text(body.experienceRequired, "Experience", { max: 100 }),
    number_of_positions: number(body.numberOfPositions, "Openings", { min: 1, max: 100000, whole: true }),
    is_active: body.isActive !== false,
  },
  skills: choices(body.requiredSkills, "Skills", SKILLS),
});

const insertSkills = (query, jobId, skills) =>
  query("INSERT INTO job_skills (job_id, skill) VALUES ?", [skills.map((skill) => [jobId, skill])]);

const createJob = async (req, res) => {
  const { columns, skills } = jobValues(req.body || {});
  const company = await ownCompany(req);
  const jobId = await transaction(async (query) => {
    const { insertId } = await query("INSERT INTO jobs SET ?", [{ ...columns, company_id: company._id, created_at: new Date() }]);
    await insertSkills(query, insertId, skills);
    return insertId;
  });
  const [job] = await findJobs("j.id = ?", [jobId]);
  res.status(201).json({ message: "Job created", job });
};

const getMyJobs = async (req, res) => res.json(await findJobs("c.user_id = ?", [req.user._id]));

const updateJob = async (req, res) => {
  const job = await ownJob(req);
  const { columns, skills } = jobValues({ ...job, ...req.body });
  await transaction(async (query) => {
    await query("UPDATE jobs SET ? WHERE id = ?", [columns, job._id]);
    await query("DELETE FROM job_skills WHERE job_id = ?", [job._id]);
    await insertSkills(query, job._id, skills);
  });
  res.json({ message: "Job updated", job: await ownJob(req) });
};

// Its applications go with it
const deleteJob = async (req, res) => {
  const job = await ownJob(req);
  const planned = (await findApplications("a.job_id = ?", [job._id])).filter(isAhead);
  const applicants = await findStudents("id", planned.map((a) => a.studentId));
  await transaction(async (query) => {
    await query("DELETE FROM jobs WHERE id = ?", [job._id]);
    for (const { userId } of applicants) await notify(query, userId, "interview_cancelled", `Your interview for ${job.title} was cancelled`);
  });
  await Promise.all(planned.map((a) => emailCancelled(a, "The company removed this job.")));
  res.json({ message: "Job deleted" });
};

// Fills in each applicant's profile and email
const withStudents = async (applications) => {
  const students = await findStudents("id", [...new Set(applications.map((a) => a.studentId))]);
  if (!students.length) return [];
  const users = await query("SELECT id, email FROM users WHERE id IN (?)", [students.map((s) => s.userId)]);
  const emails = new Map(users.map((u) => [String(u.id), u.email]));
  const byId = new Map(students.map((s) => [s._id, { ...s, userId: { _id: s.userId, email: emails.get(s.userId) } }]));
  return applications.map((a) => ({ ...a, studentId: byId.get(a.studentId) }));
};

const getJobApplications = async (req, res) => {
  const job = await ownJob(req);
  res.json(await withStudents(await findApplications("a.job_id = ?", [job._id])));
};

const getAllApplications = async (req, res) => {
  const company = await ownCompany(req);
  res.json(await withStudents(await findApplications("j.company_id = ?", [company._id])));
};

const viewStudentResume = async (req, res) => {
  const profile = await findStudent(id(req.params.studentId));
  if (!profile) throw httpError(404, "Applicant profile not found");
  if (!(await hasAppliedTo(req.user._id, profile._id))) throw httpError(403, "Access denied");
  const { _id, email } = await findUser(profile.userId);
  res.json({ profile: { ...profile, userId: { _id, email } }, resume: profile.resume });
};

const decideApplication = (status) => async (req, res) => {
  const company = await ownCompany(req);
  const [application] = await findApplications("a.id = ? AND j.company_id = ?", [id(req.params.applicationId), company._id]);
  if (!application) throw httpError(404, "Application not found");
  const word = status.toLowerCase();
  // A second click must not tell the applicant again
  if (application.status === status) return res.json({ message: `Application ${word}`, application });
  const { userId } = await findStudent(application.studentId);
  await transaction(async (query) => {
    await query("UPDATE applications SET status = ? WHERE id = ?", [status, application._id]);
    if (status === "Rejected") await query("DELETE FROM interviews WHERE application_id = ?", [application._id]);
    await notify(query, userId, `application_${word}`, `Your application for ${application.jobId.title} has been ${word}`);
  });
  if (status === "Rejected" && isAhead(application)) await emailCancelled(application, "The company decided not to go on with your application.");
  res.json({ message: `Application ${word}`, application: { ...application, status, interview: status === "Rejected" ? null : application.interview } });
};

module.exports = {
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
  approveApplication: decideApplication("Approved"),
  rejectApplication: decideApplication("Rejected"),
};
