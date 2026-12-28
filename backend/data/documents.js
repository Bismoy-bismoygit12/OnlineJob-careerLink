const { query } = require("../db");
const { httpError, id } = require("../utils/validate");

const toDocument = (row) => ({
  _id: String(row.id),
  kind: row.kind,
  title: row.title,
  createdAt: row.created_at,
});

const findDocuments = async (studentId) =>
  (await query("SELECT * FROM student_documents WHERE student_id = ? ORDER BY id", [studentId])).map(toDocument);

const documentFiles = async (studentId) =>
  (await query("SELECT file FROM student_documents WHERE student_id = ?", [studentId])).map((row) => row.file);

// Sets which of the applicant's own documents go with an application. Pass the transaction's query.
async function shareDocuments(query, applicationId, studentId, documentIds = []) {
  if (!Array.isArray(documentIds)) throw httpError(400, "Documents is not valid");
  const ids = [...new Set(documentIds.map(id))];
  if (ids.length) {
    const own = await query("SELECT id FROM student_documents WHERE student_id = ? AND id IN (?)", [studentId, ids]);
    if (own.length !== ids.length) throw httpError(400, "A document was not found. Reload the page and try again.");
  }
  await query("DELETE FROM application_documents WHERE application_id = ?", [applicationId]);
  if (ids.length) {
    await query("INSERT INTO application_documents (application_id, document_id) VALUES ?", [ids.map((d) => [applicationId, d])]);
  }
}

module.exports = { toDocument, findDocuments, documentFiles, shareDocuments };
