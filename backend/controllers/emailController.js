const { one, query, transaction } = require("../db");
const { sendWith } = require("../email");
const providers = require("../email/providers");
const { open, seal } = require("../utils/secretBox");
const { choice, httpError, id, number, text } = require("../utils/validate");

// Secrets never leave the server; the panel only learns whether they can be read.
const toProvider = (row) => ({
  _id: String(row.id),
  type: row.type,
  name: row.name,
  fromName: row.from_name,
  fromEmail: row.from_email,
  settings: JSON.parse(row.settings),
  isActive: Boolean(row.is_active),
  needsKey: open(row.secrets) === null,
  lastUsedAt: row.last_used_at,
  lastError: row.last_error,
});

const types = Object.entries(providers).map(([key, { label, note, fields }]) => ({ id: key, label, note, fields }));

// One line only: these values end up in email headers
const line = (value, label) => {
  const clean = text(value, label);
  if (/[\r\n]/.test(clean)) throw httpError(400, `${label} is not valid`);
  return clean;
};
const address = (value, label) => {
  const clean = line(value, label);
  if (!/^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/.test(clean)) throw httpError(400, `${label} is not a valid email address`);
  return clean;
};

function readValues(type, body, saved) {
  const { fields } = providers[type];
  const input = body.settings || {};
  const settings = {};
  for (const field of fields.filter((f) => !f.secret)) {
    const value = input[field.name];
    if (field.type === "number") settings[field.name] = number(value, field.label, { min: 1, max: 65535, whole: true });
    else if (field.options) settings[field.name] = choice(value, field.label, field.options);
    else settings[field.name] = line(value, field.label);
  }

  // A saved secret is kept when the field is left empty, but is never sent to a different server.
  const keep = saved && settings.host === JSON.parse(saved.settings).host ? open(saved.secrets) : null;
  const secrets = {};
  for (const field of fields.filter((f) => f.secret)) {
    secrets[field.name] = input[field.name] || !keep ? line(input[field.name], field.label) : keep[field.name];
  }

  return {
    name: line(body.name, "Name"),
    from_name: line(body.fromName, "Sender name"),
    from_email: address(body.fromEmail, "Sender email"),
    settings: JSON.stringify(settings),
    secrets: seal(secrets),
  };
}

const findRow = async (req) => {
  const row = await one("SELECT * FROM email_providers WHERE id = ?", [id(req.params.providerId)]);
  if (!row) throw httpError(404, "Email provider not found");
  return row;
};

const getEmailSettings = async (req, res) => {
  const rows = await query("SELECT * FROM email_providers ORDER BY id");
  res.json({ types, providers: rows.map(toProvider) });
};

const addProvider = async (req, res) => {
  const body = req.body || {};
  const type = choice(body.type, "Provider", Object.keys(providers));
  const values = readValues(type, body);
  const { total } = await one("SELECT COUNT(*) AS total FROM email_providers");
  await query("INSERT INTO email_providers SET ?", [{ ...values, type, is_active: total === 0, last_error: "" }]);
  res.status(201).json({ message: "Email provider added" });
};

const updateProvider = async (req, res) => {
  const row = await findRow(req);
  await query("UPDATE email_providers SET ? WHERE id = ?", [{ ...readValues(row.type, req.body || {}, row), last_error: "" }, row.id]);
  res.json({ message: "Email provider updated" });
};

const activateProvider = async (req, res) => {
  const row = await findRow(req);
  await transaction((query) => query("UPDATE email_providers SET is_active = (id = ?)", [row.id]));
  res.json({ message: "Email provider switched" });
};

const deleteProvider = async (req, res) => {
  const row = await findRow(req);
  await query("DELETE FROM email_providers WHERE id = ?", [row.id]);
  res.json({ message: "Email provider deleted" });
};

const testProvider = async (req, res) => {
  const row = await findRow(req);
  const to = address(req.body?.to, "Email address");
  await sendWith(row, {
    to,
    subject: "CareerLink test email",
    text: `This is a test from the CareerLink admin panel.\n\nIt was sent through ${row.name}, so that provider works.`,
  });
  res.json({ message: "Test email sent" });
};

module.exports = { getEmailSettings, addProvider, updateProvider, activateProvider, deleteProvider, testProvider };
