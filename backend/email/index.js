const { one, query } = require("../db");
const { httpError } = require("../utils/validate");
const { open } = require("../utils/secretBox");
const providers = require("./providers");

const escapeHtml = (value) =>
  value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Sends through one saved provider and records how it went.
async function sendWith(row, { to, subject, text }) {
  const provider = providers[row.type];
  const secrets = open(row.secrets);
  if (!provider || !secrets) throw httpError(400, `Enter the key for ${row.name} again`);

  const html = `<div style="font:16px/1.5 sans-serif">${text.split("\n\n").map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>")}</p>`).join("")}</div>`;
  let problem = "";
  try {
    await provider.send(
      { ...JSON.parse(row.settings), ...secrets },
      { from: { name: row.from_name, email: row.from_email }, to, subject, text, html }
    );
  } catch (error) {
    problem = error.name === "TimeoutError" || error.code === "ETIMEDOUT" ? "No answer from the server" : error.cause?.code || error.message;
    for (const secret of Object.values(secrets)) if (secret) problem = problem.replaceAll(secret, "***");
    problem = problem.slice(0, 400);
  }
  await query("UPDATE email_providers SET last_used_at = ?, last_error = ? WHERE id = ?", [new Date(), problem, row.id]);
  if (problem) throw httpError(400, `${row.name} did not send the email. ${problem}`);
}

// Any feature that needs to send an email calls this. The admin picks the provider in the panel.
async function sendEmail(message) {
  const row = await one("SELECT * FROM email_providers WHERE is_active = 1");
  if (!row) throw httpError(400, "No email provider is set up");
  await sendWith(row, message);
}

module.exports = { sendEmail, sendWith };
