const CompanyProfile = require("../models/CompanyProfile");
const Job = require("../models/Job");
const Application = require("../models/Application");

// True when the student has applied to at least one of this company's jobs.
const hasAppliedTo = async (companyUserId, studentProfileId) => {
  const company = await CompanyProfile.findOne({ userId: companyUserId });
  if (!company) return false;
  const jobIds = await Job.find({ companyId: company._id }).distinct("_id");
  return Boolean(await Application.exists({ studentId: studentProfileId, jobId: { $in: jobIds } }));
};

module.exports = { hasAppliedTo };
