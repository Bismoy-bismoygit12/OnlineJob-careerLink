const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { one, query, transaction } = require("../db");
const { findLogin, hashPassword } = require("../data/users");
const { sendEmail } = require("../email");
const { JWT_SECRET } = require("../middleware/auth");
const { choice, email: checkEmail, httpError, id, text } = require("../utils/validate");
const { passwordText, signedIn } = require("./authController");

// Signing up takes two steps: the form, then a code sent to that address.
// Until the code is right the details wait in `signups`, and no account exists.

const CODE_MINUTES = 10;
const MAX_WRONG = 5;
const RESEND_SECONDS = 60;
const MAX_PER_HOUR = 5; // emails to one address

const ago = (ms) => new Date(Date.now() - ms);
const newCode = () => String(crypto.randomInt(1_000_000)).padStart(6, "0");
const hashCode = (signupId, code) => crypto.createHmac("sha256", JWT_SECRET).update(`signup ${signupId} ${code}`).digest("hex");

async function sendCode(to, code) {
  try {
    await sendEmail({
      to,
      subject: `${code} is your CareerLink code`,
      text: `Your CareerLink code is ${code}\n\nType it on the sign up page to finish your account. It works for ${CODE_MINUTES} minutes.\n\nIf you did not sign up for CareerLink, you can ignore this email.`,
    });
  } catch (error) {
    // The reason is for the admin, who also sees it on the Email page.
    console.error("Sign up code not sent:", error.message);
    throw httpError(503, "We could not send the code to your email, so your account is not created. Try again later.");
  }
}

const findSignup = async (ticket) => {
  let signupId;
  try {
    signupId = jwt.verify(text(ticket, "Ticket", { max: 1000 }), JWT_SECRET).signupTicket;
  } catch {
    // handled below, like a sign up that is no longer there
  }
  const row = signupId && (await one("SELECT * FROM signups WHERE id = ?", [id(signupId)]));
  if (!row) throw httpError(410, "This sign up is too old. Fill in the form again.");
  return row;
};

// Step 1
const register = async (req, res) => {
  const body = req.body || {};
  const email = checkEmail(body.email);
  const password = passwordText(body.password);
  if (password.length < 6) throw httpError(400, "Password must be at least 6 characters");
  const role = choice(body.role, "Role", ["student", "company"]);
  const companyName = role === "company" ? text(body.companyName, "Company name") : "";

  if (await findLogin(email)) throw httpError(400, "User already exists");
  if (!(await one("SELECT id FROM email_providers WHERE is_active = 1"))) {
    throw httpError(503, "New accounts cannot be made right now, because this site cannot send emails yet. Try again later.");
  }

  await query("DELETE FROM signups WHERE created_at < ?", [ago(24 * 60 * 60 * 1000)]);
  const { sent } = await one("SELECT COALESCE(SUM(emails_sent), 0) AS sent FROM signups WHERE email = ? AND created_at > ?", [
    email,
    ago(60 * 60 * 1000),
  ]);
  if (Number(sent) >= MAX_PER_HOUR) throw httpError(429, "Too many codes were sent to this address. Try again in an hour.");

  const now = new Date();
  const { insertId } = await query("INSERT INTO signups SET ?", [
    { email, password: await hashPassword(password), role, company_name: companyName, code_hash: "", code_sent_at: now, created_at: now },
  ]);
  const code = newCode();
  await query("UPDATE signups SET code_hash = ? WHERE id = ?", [hashCode(insertId, code), insertId]);
  try {
    await sendCode(email, code);
  } catch (error) {
    await query("DELETE FROM signups WHERE id = ?", [insertId]);
    throw error;
  }
  const ticket = jwt.sign({ signupTicket: String(insertId) }, JWT_SECRET, { expiresIn: "1h" });
  res.status(202).json({ message: "Code sent", ticket, email });
};

const resendCode = async (req, res) => {
  const signup = await findSignup(req.body?.ticket);
  if (signup.emails_sent >= MAX_PER_HOUR) throw httpError(429, "Too many codes were sent to this address. Try again in an hour.");

  // Claims the slot first, so two quick clicks send one email.
  const { affectedRows } = await query("UPDATE signups SET code_sent_at = ?, emails_sent = emails_sent + 1 WHERE id = ? AND code_sent_at <= ?", [
    new Date(),
    signup.id,
    ago(RESEND_SECONDS * 1000),
  ]);
  if (!affectedRows) throw httpError(429, "Wait a minute before asking for another code.");

  const code = newCode();
  await query("UPDATE signups SET code_hash = ?, wrong_codes = 0 WHERE id = ?", [hashCode(signup.id, code), signup.id]);
  await sendCode(signup.email, code);
  res.json({ message: "Code sent" });
};

// Step 2: creates the account
const verifyCode = async (req, res) => {
  const body = req.body || {};
  const signup = await findSignup(body.ticket);
  const code = text(body.code, "Code", { max: 10 }).replace(/\s/g, "");

  if (signup.code_sent_at < ago(CODE_MINUTES * 60 * 1000)) throw httpError(400, "This code is too old. Ask for a new one.");
  // Counted before checking, so guesses sent at the same moment all count.
  const { affectedRows } = await query("UPDATE signups SET wrong_codes = wrong_codes + 1 WHERE id = ? AND wrong_codes < ?", [signup.id, MAX_WRONG]);
  if (!affectedRows) throw httpError(429, "Too many wrong codes. Ask for a new one.");
  if (!crypto.timingSafeEqual(Buffer.from(hashCode(signup.id, code)), Buffer.from(signup.code_hash))) {
    throw httpError(400, "That code is not right. Check the newest email from CareerLink.");
  }

  const { email, password, role } = signup;
  const isApproved = role === "student"; // companies wait for an admin
  try {
    const userId = await transaction(async (query) => {
      const { insertId } = await query("INSERT INTO users (email, password, role, is_approved, created_at) VALUES (?, ?, ?, ?, ?)", [
        email,
        password,
        role,
        isApproved,
        new Date(),
      ]);
      if (role === "student") await query("INSERT INTO student_profiles (user_id) VALUES (?)", [insertId]);
      else await query("INSERT INTO company_profiles (user_id, company_name, description) VALUES (?, ?, '')", [insertId, signup.company_name]);
      await query("DELETE FROM signups WHERE email = ?", [email]);
      return String(insertId);
    });
    res.status(201).json(signedIn("Registration successful", { _id: userId, email, role, isApproved }));
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") throw httpError(400, "User already exists");
    throw error;
  }
};

module.exports = { register, resendCode, verifyCode };
