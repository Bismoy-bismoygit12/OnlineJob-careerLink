const { aiReady } = require("../ai");
const { addAttempt, undoAttempt } = require("../data/attempts");
const { hasAppliedTo } = require("../data/companies");
const { findStudent, ownProfile } = require("../data/students");
const { query } = require("../db");
const { cleanDraft, findDraft, storeDraft } = require("../resume/draft");
const { makePdf } = require("../resume/pdf");
const { writeResume } = require("../resume/write");
const { removeFile, saveFile, sendFile } = require("../utils/files");
const { httpError, id, text } = require("../utils/validate");

// Keeps one applicant from using up the AI's daily limit for everyone
const AI_TRIES_A_DAY = 5;
const DAY = 24 * 60 * 60 * 1000;

// A resume is visible to its owner, to companies the student applied to, and to admins.
const downloadResume = async (req, res) => {
  const profile = await findStudent(id(req.params.studentId));
  if (!profile?.resume.uploaded) throw httpError(404, "Resume not found");

  const { role, _id } = req.user;
  const allowed =
    role === "admin" ||
    (role === "student" && profile.userId === _id) ||
    (role === "company" && (await hasAppliedTo(_id, profile._id)));
  if (!allowed) throw httpError(403, "Access denied");

  await sendFile(res, profile.resume.uploaded, { type: "application/pdf", cache: "private, no-store" });
};

// Makes a saved PDF the one companies see
const replaceResume = async (profile, stored) => {
  await query("UPDATE student_profiles SET resume_uploaded = ? WHERE id = ?", [stored, profile._id]);
  await removeFile(profile.resume.uploaded);
};

const uploadResume = async (req, res) => {
  await replaceResume(await ownProfile(req), req.savedFile);
  res.json({ message: "Resume uploaded", resumeUrl: req.savedFile });
};

const getDraft = async (req, res) => {
  const profile = await ownProfile(req);
  res.json({ draft: await findDraft(profile._id), aiReady: await aiReady() });
};

const saveDraft = async (req, res) => {
  const profile = await ownProfile(req);
  await storeDraft(profile._id, cleanDraft(req.body, profile));
  res.json({ message: "Resume text saved" });
};

const writeDraft = async (req, res) => {
  const notes = text(req.body?.notes, "Notes", { optional: true, max: 4000 });
  const profile = await ownProfile(req);
  if (!notes && !profile.education.length && !profile.skills.length && !profile.experience.length) {
    throw httpError(400, "Fill in your profile or write some notes first, so the AI has something to work with");
  }
  const tries = `resume-ai:${profile._id}`;
  const { hits } = await addAttempt(tries, DAY);
  if (hits > AI_TRIES_A_DAY) throw httpError(429, `The AI can write your resume ${AI_TRIES_A_DAY} times a day. You can still edit the text yourself.`);
  let draft;
  try {
    draft = await writeResume(profile, notes);
  } catch (error) {
    await undoAttempt(tries);
    throw error;
  }
  await storeDraft(profile._id, draft);
  res.json({ message: "Resume written" });
};

const buildPdf = async (req, profile) => {
  if (!profile.personalDetails.firstName) throw httpError(400, "Add your name on the Profile page first");
  return makePdf({ profile, email: req.user.email, draft: await findDraft(profile._id) });
};

const previewPdf = async (req, res) => {
  const pdf = await buildPdf(req, await ownProfile(req));
  res.set({ "Content-Type": "application/pdf", "Cache-Control": "private, no-store" });
  res.send(pdf);
};

const usePdf = async (req, res) => {
  const profile = await ownProfile(req);
  await replaceResume(profile, await saveFile("resumes", ".pdf", await buildPdf(req, profile)));
  res.json({ message: "Resume updated" });
};

module.exports = { downloadResume, uploadResume, getDraft, saveDraft, writeDraft, previewPdf, usePdf };
