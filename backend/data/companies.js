const { one, query } = require("../db");

const toCompany = (row) => ({
  _id: String(row.id),
  userId: String(row.user_id),
  companyName: row.company_name,
  logo: row.logo,
  address: row.address,
  description: row.description,
});

const findCompanyByUser = async (userId) => {
  const row = await one("SELECT * FROM company_profiles WHERE user_id = ?", [userId]);
  return row && toCompany(row);
};

const allCompanies = async () => (await query("SELECT * FROM company_profiles")).map(toCompany);

// True when the student has applied to at least one of this company's jobs
const hasAppliedTo = async (companyUserId, studentId) =>
  Boolean(
    await one(
      `SELECT a.id FROM applications a
      JOIN jobs j ON j.id = a.job_id
      JOIN company_profiles c ON c.id = j.company_id
      WHERE c.user_id = ? AND a.student_id = ? LIMIT 1`,
      [companyUserId, studentId]
    )
  );

module.exports = { findCompanyByUser, allCompanies, hasAppliedTo };
