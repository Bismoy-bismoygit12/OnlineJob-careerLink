const path = require("path");
const { DOCUMENT_KINDS } = require("../constants");
const { findDocuments } = require("../data/documents");
const { ownProfile } = require("../data/students");
const { one, query } = require("../db");
const { removeFile, sendFile } = require("../utils/files");
const { choice, httpError, id, text } = require("../utils/validate");

const MAX_DOCUMENTS = 20;
const TYPES = { ".pdf": "application/pdf", ".jpg": "image/jpeg", ".png": "image/png" };

const getDocuments = async (req, res) => res.json(await findDocuments((await ownProfile(req))._id));

// Runs before the file is saved
const checkDocument = async (req) => {
  const profile = await ownProfile(req);
  const { total } = await one("SELECT COUNT(*) AS total FROM student_documents WHERE student_id = ?", [profile._id]);
  if (total >= MAX_DOCUMENTS) throw httpError(400, `You can keep up to ${MAX_DOCUMENTS} documents. Delete one first.`);
  const kind = choice(req.body?.kind, "Type", DOCUMENT_KINDS);
  req.document = { student_id: profile._id, kind, title: text(req.body.title, "Name", { optional: true, max: 100 }) || kind };
};

const addDocument = async (req, res) => {
  await query("INSERT INTO student_documents SET ?", [{ ...req.document, file: req.savedFile, created_at: new Date() }]);
  res.status(201).json({ message: "Document added" });
};

const deleteDocument = async (req, res) => {
  const profile = await ownProfile(req);
  const row = await one("SELECT * FROM student_documents WHERE id = ? AND student_id = ?", [id(req.params.documentId), profile._id]);
  if (!row) throw httpError(404, "Document not found");
  await query("DELETE FROM student_documents WHERE id = ?", [row.id]);
  await removeFile(row.file);
  res.json({ message: "Document deleted" });
};

// Opens for its owner, and for a company the owner shares it with in an application. Not for admins.
const downloadDocument = async (req, res) => {
  const { role, _id } = req.user;
  const row = await one(
    role === "student"
      ? "SELECT d.file FROM student_documents d JOIN student_profiles s ON s.id = d.student_id WHERE d.id = ? AND s.user_id = ?"
      : `SELECT d.file FROM student_documents d
        JOIN application_documents ad ON ad.document_id = d.id
        JOIN applications a ON a.id = ad.application_id
        JOIN jobs j ON j.id = a.job_id
        JOIN company_profiles c ON c.id = j.company_id
        WHERE d.id = ? AND c.user_id = ? LIMIT 1`,
    [id(req.params.documentId), _id]
  );
  if (!row) throw httpError(404, "Document not found");
  await sendFile(res, row.file, { type: TYPES[path.extname(row.file)], cache: "private, no-store" });
};

module.exports = { getDocuments, checkDocument, addDocument, deleteDocument, downloadDocument };
