const { query } = require("../db");
const { httpError } = require("../utils/validate");

const toEducation = (row) => ({
  _id: String(row.id),
  institute: row.institute,
  degree: row.degree,
  cgpa: row.cgpa,
  passingYear: row.passing_year,
});
const toSkill = (row) => ({
  _id: String(row.id),
  skill: row.skill,
  yearsOfExperience: row.years_of_experience,
  relatedProjects: row.related_projects,
});
const toExperience = (row) => ({
  _id: String(row.id),
  companyName: row.company_name,
  role: row.role,
  position: row.position,
  startDate: row.start_date,
  endDate: row.end_date,
});

// Full profiles for one column: "id" or "user_id"
async function findStudents(column, ids) {
  if (!ids.length) return [];
  const profiles = await query("SELECT * FROM student_profiles WHERE ?? IN (?)", [column, ids]);
  if (!profiles.length) return [];

  const lists = async (table, convert) => {
    const rows = await query("SELECT * FROM ?? WHERE student_id IN (?) ORDER BY id", [table, profiles.map((p) => p.id)]);
    return (studentId) => rows.filter((row) => row.student_id === studentId).map(convert);
  };
  const [education, skills, experience] = await Promise.all([
    lists("student_education", toEducation),
    lists("student_skills", toSkill),
    lists("student_experience", toExperience),
  ]);

  return profiles.map((row) => ({
    _id: String(row.id),
    userId: String(row.user_id),
    personalDetails: {
      firstName: row.first_name,
      lastName: row.last_name,
      phone: row.phone,
      address: row.address,
      profileImage: row.profile_image,
    },
    education: education(row.id),
    skills: skills(row.id),
    experience: experience(row.id),
    resume: { uploaded: row.resume_uploaded, generated: row.resume_generated ?? "" },
  }));
}

const findStudent = async (id) => (await findStudents("id", [id]))[0];
const findStudentByUser = async (userId) => (await findStudents("user_id", [userId]))[0];

// The profile of the applicant who is logged in
async function ownProfile(req) {
  const profile = await findStudentByUser(req.user._id);
  if (!profile) throw httpError(404, "Profile not found");
  return profile;
}

module.exports = { ownProfile, findStudents, findStudent, findStudentByUser };
