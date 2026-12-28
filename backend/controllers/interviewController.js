const crypto = require("crypto");
const { INTERVIEW_KINDS, INTERVIEW_MINUTES } = require("../constants");
const { one, query, transaction } = require("../db");
const { findApplications } = require("../data/applications");
const { toInterview } = require("../data/interviews");
const { notify } = require("../data/notifications");
const { findStudent } = require("../data/students");
const { emailApplicant, emailCancelled } = require("../email/interviews");
const { choice, httpError, id, text } = require("../utils/validate");
const { joinRoom, videoReady } = require("../video");

const YEAR = 366 * 86400000;

const ownApplication = async (req) => {
  const [application] = await findApplications(
    "a.id = ? AND j.company_id = (SELECT id FROM company_profiles WHERE user_id = ?)",
    [id(req.params.applicationId), req.user._id]
  );
  if (!application) throw httpError(404, "Application not found");
  return application;
};

function startTime(value) {
  const clean = text(value, "Date and time");
  const start = new Date(clean);
  if (!/^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(clean) || Number.isNaN(start.getTime())) throw httpError(400, "Date and time is not valid");
  // A few minutes of slack, so "now" works
  if (start < Date.now() - 5 * 60000) throw httpError(400, "Choose a time that has not passed yet");
  if (start > Date.now() + YEAR) throw httpError(400, "Choose a date within a year");
  start.setUTCSeconds(0, 0);
  return start;
}

// The company's time zone, named in the notification so nobody has to guess
function describe({ kind, starts_at: start, address }, timeZone) {
  const options = { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" };
  let when;
  try {
    when = new Intl.DateTimeFormat("en-GB", { ...options, hour12: true, timeZone: text(timeZone, "Time zone") }).format(start);
  } catch {
    when = new Intl.DateTimeFormat("en-GB", { ...options, hour12: true, timeZone: "UTC" }).format(start);
  }
  return kind === "Online" ? `${when}, online video call` : `${when}, in person at ${address}`;
}

const tell = (query, userId, type, message) => notify(query, userId, type, message.length > 500 ? `${message.slice(0, 499)}…` : message);

// Is LiveKit set up, so the company can offer a video call?
const getVideoReady = async (req, res) => res.json({ ready: await videoReady() });

// Sets the interview, or changes the one already set
const saveInterview = async (req, res) => {
  const application = await ownApplication(req);
  if (application.status !== "Approved") throw httpError(400, "Approve the applicant first");
  const body = req.body || {};
  const kind = choice(body.kind, "Interview type", INTERVIEW_KINDS);
  if (kind === "Online" && !(await videoReady())) throw httpError(400, "Video calls are not set up yet. Choose In person or ask the CareerLink admin.");
  const values = {
    kind,
    starts_at: startTime(body.startsAt),
    minutes: choice(Number(body.minutes), "Length", INTERVIEW_MINUTES),
    address: kind === "In person" ? text(body.address, "Address") : "",
    note: text(body.note, "Note", { optional: true, max: 1000 }),
  };
  const before = application.interview;
  if (
    before && before.startsAt.getTime() === values.starts_at.getTime() &&
    ["kind", "minutes", "address", "note"].every((name) => before[name] === values[name])
  ) return res.json({ message: "Nothing changed", emailed: null });

  const { userId } = await findStudent(application.studentId);
  const when = describe(values, body.timeZone);
  const word = application.interview ? "changed" : "set";
  await transaction(async (query) => {
    await query("INSERT INTO interviews SET ? ON DUPLICATE KEY UPDATE ?", [
      { ...values, application_id: application._id, room: crypto.randomUUID(), created_at: new Date() },
      values,
    ]);
    await tell(query, userId, "interview_set", `Interview ${word} for ${application.jobId.title}: ${when}`);
  });
  const { title, companyId: company } = application.jobId;
  const emailed = await emailApplicant(application.studentId, `Interview ${word}: ${title}`, [
    before
      ? `${company.companyName} changed your interview for ${title}. These are the new details.`
      : `${company.companyName} would like to interview you for ${title}.`,
    `When: ${when}\nLength: ${values.minutes} minutes`,
    values.note && `Note from the company:\n${values.note}`,
    kind === "Online"
      ? "To join, log in to CareerLink and open Applications. The Join button shows 15 minutes before the interview."
      : "You can also see this on CareerLink under Applications.",
  ]);
  res.json({ message: `Interview ${word}`, emailed });
};

const cancelInterview = async (req, res) => {
  const application = await ownApplication(req);
  if (!application.interview) throw httpError(404, "Interview not found");
  const { userId } = await findStudent(application.studentId);
  await transaction(async (query) => {
    await query("DELETE FROM interviews WHERE application_id = ?", [application._id]);
    await tell(query, userId, "interview_cancelled", `Your interview for ${application.jobId.title} was cancelled`);
  });
  const emailed = await emailCancelled(application, "If the company sets a new date, you get another email.");
  res.json({ message: "Interview cancelled", emailed });
};

// Only the applicant and the company of this application find it
const ownCall = async (req) => {
  const row = await one(
    `SELECT i.*, j.title, c.company_name, s.first_name, s.last_name, u.email
    FROM interviews i
    JOIN applications a ON a.id = i.application_id
    JOIN jobs j ON j.id = a.job_id
    JOIN company_profiles c ON c.id = j.company_id
    JOIN student_profiles s ON s.id = a.student_id
    JOIN users u ON u.id = s.user_id
    WHERE i.application_id = ? AND i.kind = 'Online' AND ${req.user.role === "company" ? "c.user_id" : "s.user_id"} = ?`,
    [id(req.params.applicationId), req.user._id]
  );
  if (!row) throw httpError(404, "This interview was cancelled or is not a video call");
  const applicant = [row.first_name, row.last_name].filter(Boolean).join(" ") || row.email.split("@")[0];
  return { row, names: { company: row.company_name, student: applicant } };
};

const getCall = async (req, res) => {
  const { row, names } = await ownCall(req);
  res.json({ ...toInterview(row), jobTitle: row.title, withName: names[req.user.role === "company" ? "student" : "company"] });
};

const joinCall = async (req, res) => {
  const { row, names } = await ownCall(req);
  const { opensAt, closesAt } = toInterview(row);
  if (Date.now() < opensAt) throw httpError(400, "The call opens 15 minutes before the interview");
  if (Date.now() > closesAt) throw httpError(400, "This interview is over");
  res.json(await joinRoom({ room: row.room, identity: req.user.role, name: names[req.user.role] }));
};

module.exports = { getVideoReady, saveInterview, cancelInterview, getCall, joinCall };
