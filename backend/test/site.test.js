// Runs the real app against an empty test database: npm test
// Uses the DB_ settings, with the database "careerlink_test", which is deleted first.
const crypto = require("crypto");
const os = require("os");
const fs = require("fs");
const path = require("path");
const { after, before, test } = require("node:test");
const assert = require("node:assert/strict");

require("dotenv").config({ path: path.join(__dirname, "../../.env"), quiet: true });
const uploads = fs.mkdtempSync(path.join(os.tmpdir(), "careerlink-test-"));
Object.assign(process.env, {
  DB_NAME: "careerlink_test",
  DATABASE_URL: "",
  MYSQL_URL: "",
  JWT_SECRET: "test ".repeat(12),
  ADMIN_EMAIL: "admin.test@gmail.com",
  ADMIN_PASSWORD: "a long admin password",
  AUTH_RATE_LIMIT: "100000",
  UPLOADS_DIR: uploads,
});

const jwt = require("jsonwebtoken");
const mysql = require("mysql2/promise");
const { Secret, TOTP } = require("otpauth");
const { connectDB, one, query } = require("../db");
const ensureAdmin = require("../utils/ensureAdmin");
const providers = require("../email/providers");
const { seal } = require("../utils/secretBox");

const emails = [];
providers.brevo.send = async (config, message) => void emails.push(message);

let base, server;

async function call(method, address, { token, body, form, headers } = {}) {
  const response = await fetch(base + address, {
    method,
    headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(body && { "Content-Type": "application/json" }), ...headers },
    body: form ?? (body && JSON.stringify(body)),
  });
  const text = await response.text();
  let data = text;
  try {
    data = JSON.parse(text);
  } catch {
    // a page or a file
  }
  return { status: response.status, headers: response.headers, data };
}

const PASSWORD = "Rickshaw-42";

async function mailTo(address, about) {
  for (let i = 0; i < 100; i++) {
    const found = emails.findLast((m) => m.to === address && m.subject.includes(about));
    if (found) return found;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error(`No email to ${address} about ${about}`);
}

async function signUp(name, role, extra = {}) {
  const email = `${name}@gmail.com`;
  const { data } = await call("POST", "/api/auth/register", { body: { email, password: PASSWORD, role, ...extra } });
  const code = (await mailTo(email, "is your CareerLink code")).subject.slice(0, 6);
  const made = await call("POST", "/api/auth/register/verify", { body: { ticket: data.ticket, code } });
  assert.equal(made.status, 201, JSON.stringify(made.data));
  return { email, id: made.data.user.id, token: made.data.token };
}

const login = (email, password, role = "student") => call("POST", "/api/auth/login", { body: { email, password, role } });

let admin, applicant, company, job;
const JOB = {
  title: "Python intern", description: "Work", salary: "15,000 BDT", position: "Intern", jobType: "Part-time",
  experienceRequired: "None", numberOfPositions: 1, requiredSkills: ["Python"],
};

before(async () => {
  const { DB_HOST: host = "127.0.0.1", DB_PORT: port = 3306, DB_USER: user = "root", DB_PASSWORD: password = "" } = process.env;
  const connection = await mysql.createConnection({ host, port: Number(port), user, password });
  await connection.query("DROP DATABASE IF EXISTS careerlink_test");
  await connection.end();
  await connectDB();
  await ensureAdmin();
  server = require("../app").listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
  await query("INSERT INTO email_providers SET ?", [
    { type: "brevo", name: "Test", from_name: "CareerLink", from_email: "no-reply@example.com", settings: "{}", secrets: seal({ apiKey: "x" }), is_active: 1 },
  ]);

  const first = await call("POST", "/api/auth/admin/login", { body: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD } });
  const code = new TOTP({ secret: Secret.fromBase32(first.data.setup.secret) }).generate();
  admin = (await call("POST", "/api/auth/admin/verify", { body: { ticket: first.data.ticket, code } })).data.token;

  applicant = await signUp("rahim.test", "student");
  company = await signUp("company.test", "company", { companyName: "Test Ltd" });
  await call("PUT", `/api/admin/companies/${company.id}/approve`, { token: admin });
  job = (await call("POST", "/api/company/jobs", { token: company.token, body: JOB })).data.job;
});

after(() => {
  fs.rmSync(uploads, { recursive: true, force: true });
  server.closeAllConnections();
  setTimeout(() => process.exit(), 100); // the database pool stays open otherwise
});

test("a login opens only what belongs to it", async () => {
  assert.equal((await call("GET", "/api/student/profile")).status, 401);
  assert.equal((await call("GET", "/api/student/profile", { token: applicant.token })).status, 200);
  assert.equal((await call("GET", "/api/company/profile", { token: applicant.token })).status, 403);
  assert.equal((await call("GET", "/api/admin/statistics", { token: company.token })).status, 403);
  assert.equal((await call("GET", "/api/admin/statistics", { token: admin })).status, 200);
});

test("logins from before the update keep working, unsigned ones do not", async () => {
  const old = jwt.sign({ userId: applicant.id }, process.env.JWT_SECRET, { expiresIn: "7d" });
  assert.equal((await call("GET", "/api/student/profile", { token: old })).status, 200);
  const none = jwt.sign({ userId: applicant.id }, "", { algorithm: "none" });
  assert.equal((await call("GET", "/api/student/profile", { token: none })).status, 401);
  const noCode = jwt.sign({ userId: String((await one("SELECT id FROM users WHERE role = 'admin'")).id) }, process.env.JWT_SECRET);
  assert.equal((await call("GET", "/api/admin/statistics", { token: noCode })).status, 401);
});

test("answers and pages carry the protective headers", async () => {
  const api = await call("GET", "/api/student/profile", { token: applicant.token });
  assert.equal(api.headers.get("cache-control"), "no-store");
  assert.equal(api.headers.get("x-content-type-options"), "nosniff");
  assert.equal(api.headers.get("x-powered-by"), null);
  assert.ok(api.headers.get("strict-transport-security"));
  const missing = await call("GET", "/_next/static/gone.js");
  assert.equal(missing.status, 404);
  assert.equal((await call("GET", "/wp-login.php")).status, 404);
  assert.ok(!JSON.stringify(missing.data).includes(path.sep + "out"));
});

test("the pages open, and only their own scripts may run", { skip: !fs.existsSync(path.join(__dirname, "../../frontend/out")) && "run npm run build first" }, async () => {
  for (const address of ["/", "/login", "/register?role=company", "/jobs", "/company/jobs", "/admin", "/admin/email", "/interview?id=1", "/Login/"]) {
    const page = await call("GET", address);
    assert.equal(page.status, 200, address);
    const policy = page.headers.get("content-security-policy");
    assert.ok(!policy.includes("unsafe-inline"), address);
    const inside = [...page.data.matchAll(/<script>([^]*?)<\/script>/g)];
    assert.ok(inside.length > 0, address);
    for (const [, code] of inside) assert.ok(policy.includes(crypto.createHash("sha256").update(code).digest("base64")), address);
    assert.ok(!/ style="/.test(page.data), `${address} has a style attribute, which the policy blocks`);
  }
  assert.equal((await call("GET", "/admin")).headers.get("x-robots-tag"), "noindex");
  assert.equal((await call("GET", "/no-such-page")).status, 404);
  // Without its policy a page must not open
  assert.equal((await call("GET", "/login.html")).status, 404);
  assert.ok((await call("GET", "/interview/42")).data.includes("<html"));
});

test("weak passwords are refused", async () => {
  for (const password of ["short1", "password123", "aaaaaaaaaa", "weak.test", "x".repeat(80)]) {
    const answer = await call("POST", "/api/auth/register", { body: { email: "weak.test@gmail.com", password, role: "student" } });
    assert.equal(answer.status, 400, password);
  }
});

test("guessing at one account locks it, also with the right password", async () => {
  const { email } = await signUp("locked.test", "student");
  for (let i = 0; i < 10; i++) assert.equal((await login(email, "wrong password")).status, 401);
  assert.equal((await login(email, PASSWORD)).status, 429);
  // An address without an account behaves the same
  for (let i = 0; i < 10; i++) assert.equal((await login("nobody.test@gmail.com", "wrong password")).status, 401);
  assert.equal((await login("nobody.test@gmail.com", "wrong password")).status, 429);
  assert.equal((await login(applicant.email, PASSWORD)).status, 200);
});

test("a forgotten password can be reset, once, and ends every login", async () => {
  const { email, token } = await signUp("forgot.test", "student");
  const known = await call("POST", "/api/auth/forgot-password", { body: { email } });
  const unknown = await call("POST", "/api/auth/forgot-password", { body: { email: "nobody2.test@gmail.com" } });
  assert.equal(known.status, 202);
  assert.deepEqual([unknown.status, unknown.data], [known.status, known.data]);

  const code = (await mailTo(email, "password code")).subject.slice(0, 8);
  const password = "Hilsa-and-rice";
  const reset = (code, address = email) => call("POST", "/api/auth/reset-password", { body: { email: address, code, password } });
  assert.equal((await reset(code === "00000000" ? "00000001" : "00000000")).status, 400);
  assert.equal((await reset(code, applicant.email)).status, 400);
  assert.equal((await reset(code)).status, 200);
  assert.equal((await reset(code)).status, 400);
  assert.equal((await call("GET", "/api/student/profile", { token })).status, 401);
  assert.equal((await login(email, PASSWORD)).status, 401);
  assert.equal((await login(email, password)).status, 200);
  await mailTo(email, "password was changed");
});

test("five wrong reset codes make the right one useless", async () => {
  const { email } = await signUp("guess.test", "student");
  await call("POST", "/api/auth/forgot-password", { body: { email } });
  const code = (await mailTo(email, "password code")).subject.slice(0, 8);
  const reset = (code) => call("POST", "/api/auth/reset-password", { body: { email, code, password: "Hilsa-and-rice" } });
  for (let i = 0; i < 5; i++) await reset("1");
  assert.equal((await reset(code)).status, 400);
  assert.equal((await login(email, PASSWORD)).status, 200);
});

test("the admin password cannot be reset by email", async () => {
  await call("POST", "/api/auth/forgot-password", { body: { email: process.env.ADMIN_EMAIL } });
  await new Promise((resolve) => setTimeout(resolve, 200));
  assert.ok(!emails.some((m) => m.to === process.env.ADMIN_EMAIL));
});

test("changing the password keeps this device and logs out the others", async () => {
  const { email, token } = await signUp("change.test", "student");
  const change = (body, as = token) => call("PUT", "/api/account/password", { token: as, body });
  assert.equal((await change({ current: "wrong", password: "Hilsa-and-rice" })).status, 400);
  const changed = await change({ current: PASSWORD, password: "Hilsa-and-rice" });
  assert.equal(changed.status, 200);
  assert.equal((await call("GET", "/api/student/profile", { token })).status, 401);
  assert.equal((await call("GET", "/api/student/profile", { token: changed.data.token })).status, 200);
  const again = await call("POST", "/api/account/end-other-sessions", { token: changed.data.token });
  assert.equal((await call("GET", "/api/student/profile", { token: changed.data.token })).status, 401);
  assert.equal((await call("GET", "/api/student/profile", { token: again.data.token })).status, 200);
  assert.equal((await login(email, "Hilsa-and-rice")).status, 200);
});

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNg+M9QDwADggF/WfVfAAAAAElFTkSuQmCC", "base64");
const send = (address, field, type, bytes, values = {}) => {
  const form = new FormData();
  for (const [name, value] of Object.entries(values)) form.append(name, value);
  form.append(field, new Blob([bytes], { type }), "file");
  return call("POST", address, { token: applicant.token, form });
};

test("an upload must be what it says it is", async () => {
  assert.equal((await send("/api/student/profile/image", "profileImage", "image/png", "<script>alert(1)</script>")).status, 400);
  assert.equal((await send("/api/student/resume/upload", "resume", "application/pdf", PNG)).status, 400);
  assert.equal((await send("/api/student/documents", "document", "application/pdf", "<html>", { kind: "NID" })).status, 400);
  assert.equal((await send("/api/student/profile/image", "profileImage", "image/png", PNG)).status, 200);
  assert.equal((await send("/api/student/resume/upload", "resume", "application/pdf", "%PDF-1.4\n")).status, 200);
});

test("a document opens only for its owner and the company it is shared with", async () => {
  const other = await signUp("other.test", "student");
  assert.equal((await send("/api/student/documents", "document", "image/png", PNG, { kind: "NID" })).status, 201);
  const [{ _id }] = (await call("GET", "/api/student/documents", { token: applicant.token })).data;
  const open = async (token) => (await call("GET", `/api/documents/${_id}`, { token })).status;
  assert.equal(await open(applicant.token), 200);
  assert.equal(await open(other.token), 404);
  assert.equal(await open(company.token), 404);
  const stolen = await call("POST", `/api/student/jobs/${job._id}/apply`, { token: other.token, body: { documents: [_id] } });
  assert.equal(stolen.status, 400);
  assert.equal((await call("POST", `/api/student/jobs/${job._id}/apply`, { token: applicant.token, body: { documents: [_id] } })).status, 200);
  assert.equal(await open(company.token), 200);
  assert.equal(await open(admin), 403);
});

test("a skill can be added once", async () => {
  const skill = { skill: "Python", yearsOfExperience: 1 };
  const added = await call("POST", "/api/student/skills", { token: applicant.token, body: skill });
  assert.equal(added.status, 200);
  assert.equal((await call("POST", "/api/student/skills", { token: applicant.token, body: skill })).status, 400);
  const { _id } = added.data.profile.skills[0];
  assert.equal((await call("PUT", `/api/student/skills/${_id}`, { token: applicant.token, body: { yearsOfExperience: 2 } })).status, 200);
});

test("approving twice tells the applicant once", async () => {
  const [{ _id }] = (await call("GET", "/api/company/applications", { token: company.token })).data;
  for (let i = 0; i < 2; i++) assert.equal((await call("PUT", `/api/company/applications/${_id}/approve`, { token: company.token })).status, 200);
  const { data } = await call("GET", "/api/student/notifications", { token: applicant.token });
  assert.equal(data.filter((n) => n.type === "application_approved").length, 1);
});

test("jobs of a rejected company are hidden and cannot be applied to", async () => {
  const other = await signUp("late.test", "student");
  const seen = async () => (await call("GET", "/api/student/jobs", { token: other.token })).data.length;
  assert.equal(await seen(), 1);
  await call("PUT", `/api/admin/companies/${company.id}/reject`, { token: admin });
  assert.equal(await seen(), 0);
  assert.equal((await call("POST", `/api/student/jobs/${job._id}/apply`, { token: other.token, body: {} })).status, 404);
  await call("PUT", `/api/admin/companies/${company.id}/approve`, { token: admin });
  assert.equal(await seen(), 1);
});

test("deleting a company tells applicants their interview is off", async () => {
  const [{ _id }] = (await call("GET", "/api/company/applications", { token: company.token })).data;
  const interview = { kind: "In person", startsAt: new Date(Date.now() + 86400000).toISOString(), minutes: 30, address: "Dhaka" };
  assert.equal((await call("PUT", `/api/company/applications/${_id}/interview`, { token: company.token, body: interview })).status, 200);
  assert.equal((await call("DELETE", `/api/admin/users/${company.id}`, { token: admin })).status, 200);
  await mailTo(applicant.email, "Interview cancelled");
  const { data } = await call("GET", "/api/student/notifications", { token: applicant.token });
  assert.equal(data.filter((n) => n.type === "interview_cancelled").length, 1);
});
