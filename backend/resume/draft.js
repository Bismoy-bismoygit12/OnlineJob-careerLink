const { one, query } = require("../db");
const { httpError, text } = require("../utils/validate");

// The written part of a resume:
// { headline, summary, experience: [{ id, points }], projects: [line], achievements: [line] }
// Names, dates, degrees, skills and contact details are not in here. They always come from the
// profile, so neither the AI nor an old draft can get them wrong.
const LIMITS = { headline: 120, summary: 1000, line: 300, lines: 10 };

const lines = (value, label) => {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw httpError(400, `${label} is not valid`);
  const clean = value.map((line) => text(line, label, { optional: true, max: LIMITS.line })).filter(Boolean);
  if (clean.length > LIMITS.lines) throw httpError(400, `${label} can have up to ${LIMITS.lines} lines`);
  return clean;
};

function cleanDraft(body, profile) {
  const experience = Array.isArray(body?.experience) ? body.experience : [];
  return {
    headline: text(body?.headline, "Headline", { optional: true, max: LIMITS.headline }),
    summary: text(body?.summary, "Summary", { optional: true, max: LIMITS.summary }),
    experience: profile.experience
      .map(({ _id }) => ({ id: _id, points: lines(experience.find((e) => e?.id === _id)?.points, "Work experience") }))
      .filter((e) => e.points.length),
    projects: lines(body?.projects, "Projects"),
    achievements: lines(body?.achievements, "Achievements"),
  };
}

async function findDraft(studentId) {
  const row = await one("SELECT * FROM student_resumes WHERE student_id = ?", [studentId]);
  return row ? { ...JSON.parse(row.draft), updatedAt: row.updated_at } : null;
}

const storeDraft = (studentId, draft) =>
  query("REPLACE INTO student_resumes SET ?", [{ student_id: studentId, draft: JSON.stringify(draft), updated_at: new Date() }]);

module.exports = { LIMITS, cleanDraft, findDraft, storeDraft };
