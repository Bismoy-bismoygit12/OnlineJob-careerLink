const { one, query, transaction } = require("../db");
const { findApplications } = require("../data/applications");
const { allCompanies } = require("../data/companies");
const { documentFiles } = require("../data/documents");
const { notify } = require("../data/notifications");
const { findStudents, findStudentByUser } = require("../data/students");
const { findUser, toUser } = require("../data/users");
const { emailCancelled, isAhead } = require("../email/interviews");
const { removeFile } = require("../utils/files");
const { httpError, id } = require("../utils/validate");

const usersWithProfiles = async (role, loadProfiles) => {
  const rows = await query("SELECT * FROM users WHERE role = ? ORDER BY created_at DESC, id DESC", [role]);
  const profiles = new Map((await loadProfiles(rows.map((r) => r.id))).map((p) => [p.userId, p]));
  return rows.map(toUser).map((user) => ({ ...user, profile: profiles.get(user._id) ?? null }));
};

const getAllStudents = async (req, res) => {
  res.json(await usersWithProfiles("student", (ids) => findStudents("user_id", ids)));
};

const getAllCompanies = async (req, res) => {
  res.json(await usersWithProfiles("company", allCompanies));
};

// Approving also lets back in a company that was rejected earlier.
const decideCompany = (approved) => async (req, res) => {
  const company = await findUser(id(req.params.companyId));
  if (company?.role !== "company") throw httpError(404, "Company not found");
  const word = approved ? "approved" : "rejected";
  await transaction(async (query) => {
    await query("UPDATE users SET is_approved = ?, is_active = ? WHERE id = ?", [approved, approved, company._id]);
    await notify(query, company._id, `company_${word}`, `Your company account has been ${word}`);
  });
  res.json({ message: `Company ${word}`, company: await findUser(company._id) });
};

const getStatistics = async (req, res) => {
  const counts = await one(`SELECT
    (SELECT COUNT(*) FROM users) AS totalUsers,
    (SELECT COUNT(*) FROM users WHERE role = 'student') AS totalStudents,
    (SELECT COUNT(*) FROM users WHERE role = 'company') AS totalCompanies,
    (SELECT COUNT(*) FROM jobs) AS totalJobs,
    (SELECT COUNT(*) FROM jobs WHERE is_active = 1) AS activeJobs,
    (SELECT COUNT(*) FROM applications) AS totalApplications,
    (SELECT COUNT(*) FROM applications WHERE status = 'Approved') AS approvedApplications,
    (SELECT COUNT(*) FROM applications WHERE status = 'Pending') AS pendingApplications`);
  res.json(counts);
};

// The database removes the profile, jobs, applications and notifications with the user.
const deleteUser = async (req, res) => {
  const user = await findUser(id(req.params.userId));
  if (!user) throw httpError(404, "User not found");
  if (user.role === "admin") throw httpError(400, "Admin accounts cannot be deleted");

  let files = [];
  let planned = []; // interviews that will not take place
  if (user.role === "student") {
    const profile = await findStudentByUser(user._id);
    files = [profile?.personalDetails.profileImage, profile?.resume.uploaded, ...(profile ? await documentFiles(profile._id) : [])];
  } else {
    files = [(await one("SELECT logo FROM company_profiles WHERE user_id = ?", [user._id]))?.logo];
    planned = (await findApplications("j.company_id = (SELECT id FROM company_profiles WHERE user_id = ?)", [user._id])).filter(isAhead);
  }
  const applicants = new Map((await findStudents("id", planned.map((a) => a.studentId))).map((s) => [s._id, s.userId]));
  await transaction(async (query) => {
    await query("DELETE FROM users WHERE id = ?", [user._id]);
    for (const { studentId, jobId: job } of planned) {
      await notify(query, applicants.get(studentId), "interview_cancelled", `Your interview for ${job.title} was cancelled`);
    }
  });
  await Promise.all(files.map(removeFile));
  await Promise.all(planned.map((a) => emailCancelled(a, "The company is no longer on CareerLink.")));
  res.json({ message: "User deleted successfully" });
};

module.exports = {
  getAllStudents,
  getAllCompanies,
  approveCompany: decideCompany(true),
  rejectCompany: decideCompany(false),
  getStatistics,
  deleteUser,
};
