const { query } = require("../db");
const { findJobs } = require("./jobs");

// Applications with their job filled in, newest first. `where` as in findJobs.
async function findApplications(where, params) {
  const rows = await query(
    `SELECT a.* FROM applications a JOIN jobs j ON j.id = a.job_id
    WHERE ${where} ORDER BY a.applied_at DESC, a.id DESC`,
    params
  );
  if (!rows.length) return [];
  const jobs = new Map((await findJobs("j.id IN (?)", [rows.map((r) => r.job_id)])).map((job) => [job._id, job]));
  return rows.map((row) => ({
    _id: String(row.id),
    jobId: jobs.get(String(row.job_id)),
    studentId: String(row.student_id),
    status: row.status,
    appliedAt: row.applied_at,
  }));
}

module.exports = { findApplications };
