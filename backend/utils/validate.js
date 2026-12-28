// Errors with a status are shown to the user by the error handler in server.js
function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

// Each check returns the cleaned value or throws a 400.
// They also keep objects and arrays out of SQL parameters, where mysql2 would expand them.
function text(value, label, { max = 255, optional = false } = {}) {
  if (value === undefined || value === null || value === "") {
    if (optional) return "";
    throw httpError(400, `${label} is required`);
  }
  if (typeof value !== "string" && typeof value !== "number") throw httpError(400, `${label} is not valid`);
  const clean = String(value).trim();
  if (!clean && !optional) throw httpError(400, `${label} is required`);
  if (clean.length > max) throw httpError(400, `${label} is too long`);
  return clean;
}

function number(value, label, { min, max, whole = false }) {
  const clean = Number(text(value, label));
  if (!Number.isFinite(clean) || clean < min || clean > max || (whole && !Number.isInteger(clean))) {
    throw httpError(400, `${label} must be a ${whole ? "whole " : ""}number between ${min} and ${max}`);
  }
  return clean;
}

function choice(value, label, options) {
  if (!options.includes(value)) throw httpError(400, `${label} is not valid`);
  return value;
}

function choices(value, label, options) {
  const list = [...new Set([value ?? []].flat())];
  if (!list.length) throw httpError(400, `${label} is required`);
  return list.map((item) => choice(item, label, options));
}

function date(value, label) {
  const clean = text(value, label).slice(0, 10);
  const parsed = new Date(`${clean}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean) || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== clean) {
    throw httpError(400, `${label} is not a valid date`);
  }
  return clean;
}

function email(value) {
  const clean = text(value, "Email", { max: 191 }).toLowerCase();
  if (!/^[^\s@]+@gmail\.com$/.test(clean)) throw httpError(400, "Email must be a valid Gmail address");
  return clean;
}

// Ids from the address; anything else matches no row. MySQL would read "12abc" as 12.
const id = (value) => (/^\d{1,10}$/.test(value) ? Number(value) : 0);

module.exports = { httpError, text, number, choice, choices, date, email, id };
