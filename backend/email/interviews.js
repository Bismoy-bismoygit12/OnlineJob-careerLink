const { findStudent } = require("../data/students");
const { findUser } = require("../data/users");
const { sendEmail } = require(".");

// Tells an applicant about an interview by email. The site already shows it, so a failed email
// never undoes the change: this returns false and the reason is on the admin's Email page.
async function emailApplicant(studentId, subject, paragraphs) {
  try {
    const profile = await findStudent(studentId);
    const { email } = await findUser(profile.userId);
    const { firstName } = profile.personalDetails;
    await sendEmail({
      to: email,
      subject: subject.replace(/\s+/g, " "),
      text: [`Hello${firstName ? ` ${firstName}` : ""},`, ...paragraphs.filter(Boolean)].join("\n\n"),
    });
    return true;
  } catch (error) {
    console.error("Interview email not sent:", error.message);
    return false;
  }
}

const isAhead = ({ interview }) => Boolean(interview && interview.closesAt > new Date());

const emailCancelled = ({ studentId, jobId: job }, reason) =>
  emailApplicant(studentId, `Interview cancelled: ${job.title}`, [
    `Your interview with ${job.companyId.companyName} for ${job.title} was cancelled.`,
    reason,
  ]);

module.exports = { emailApplicant, emailCancelled, isAhead };
