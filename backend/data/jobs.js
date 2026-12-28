const { query } = require("../db");

// `where` is SQL written in this project, never user input; values go in `params`.
// companyId holds the company's public details.
async function findJobs(where, params = []) {
  const rows = await query(
    `SELECT j.*, c.company_name, c.logo FROM jobs j
    JOIN company_profiles c ON c.id = j.company_id
    WHERE ${where} ORDER BY j.created_at DESC, j.id DESC`,
    params
  );
  if (!rows.length) return [];
  const skills = await query("SELECT job_id, skill FROM job_skills WHERE job_id IN (?) ORDER BY id", [rows.map((r) => r.id)]);
  return rows.map((row) => ({
    _id: String(row.id),
    companyId: { _id: String(row.company_id), companyName: row.company_name, logo: row.logo },
    title: row.title,
    description: row.description,
    requiredSkills: skills.filter((s) => s.job_id === row.id).map((s) => s.skill),
    salary: row.salary,
    position: row.position,
    jobType: row.job_type,
    experienceRequired: row.experience_required,
    numberOfPositions: row.number_of_positions,
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
  }));
}

// What applicants may see: open jobs of companies the admin approves of right now
const OPEN_JOB = "j.is_active = 1 AND c.user_id IN (SELECT id FROM users WHERE is_active = 1 AND is_approved = 1)";

module.exports = { findJobs, OPEN_JOB };
