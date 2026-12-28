const jwt = require("jsonwebtoken");
const { Secret, TOTP } = require("otpauth");
const QRCode = require("qrcode");
const { one, query } = require("../db");
const { addAttempt, clearAttempts } = require("../data/attempts");
const { checkPassword, findLogin, findUser } = require("../data/users");
const { JWT_SECRET } = require("../middleware/auth");
const { httpError, id, text } = require("../utils/validate");
const { passwordText } = require("./authController");

const PERIOD = 30;
const MAX_WRONG = 5;
const LOCK_MS = 15 * 60 * 1000;

const totp = (email, secret) =>
  new TOTP({ issuer: "CareerLink Admin", label: email, secret: Secret.fromBase32(secret), period: PERIOD, digits: 6 });

// Step 1: email and password. The answer holds a ticket that is only good for step 2,
// and on the first login the QR code for the authenticator app.
const startLogin = async (req, res) => {
  const body = req.body || {};
  const email = text(body.email, "Email").toLowerCase();
  const password = passwordText(body.password);

  const found = email === process.env.ADMIN_EMAIL?.trim().toLowerCase() ? await findLogin(email) : null;
  if (!found || found.user.role !== "admin" || !found.user.isActive || !(await checkPassword(password, found.hash))) {
    throw httpError(401, "Invalid credentials");
  }

  const { _id } = found.user;
  const answer = { ticket: jwt.sign({ adminTicket: _id }, JWT_SECRET, { expiresIn: "10m" }) };

  // INSERT IGNORE keeps an existing secret, so a QR code scanned a moment ago stays valid.
  await query("INSERT IGNORE INTO admin_authenticators (user_id, secret) VALUES (?, ?)", [_id, new Secret({ size: 20 }).base32]);
  const { secret, enabled } = await one("SELECT * FROM admin_authenticators WHERE user_id = ?", [_id]);
  if (!enabled) answer.setup = { secret, qr: await QRCode.toDataURL(totp(email, secret).toString(), { width: 220, margin: 2 }) };

  res.set("Cache-Control", "no-store").json(answer);
};

// Step 2: the 6-digit code. The first accepted code also turns the authenticator on.
const finishLogin = async (req, res) => {
  const body = req.body || {};
  let ticket;
  try {
    ticket = jwt.verify(text(body.ticket, "Ticket", { max: 1000 }), JWT_SECRET);
  } catch {
    throw httpError(401, "This login took too long. Enter your password again.");
  }
  const user = await findUser(id(ticket.adminTicket));
  if (user?.role !== "admin" || !user.isActive) throw httpError(401, "Invalid credentials");

  const code = text(body.code, "Code", { max: 10 }).replace(/\s/g, "");
  const row = await one("SELECT * FROM admin_authenticators WHERE user_id = ?", [user._id]);
  if (!row) throw httpError(401, "This login took too long. Enter your password again.");

  // Counted before checking, so guesses sent at the same moment all count. A right code clears it.
  const attempts = `admin-code:${user._id}`;
  if ((await addAttempt(attempts, LOCK_MS)).hits > MAX_WRONG) throw httpError(429, "Too many wrong codes. Try again in 15 minutes.");

  // One step either way allows for a phone clock that is slightly off.
  const delta = /^\d{6}$/.test(code) ? totp(user.email, row.secret).validate({ token: code, window: 1 }) : null;
  const step = Math.floor(Date.now() / 1000 / PERIOD) + (delta ?? 0);
  // Each code works once: the update only matches when this step is newer than the last one used.
  const accepted =
    delta !== null &&
    (await query("UPDATE admin_authenticators SET enabled = 1, last_step = ? WHERE user_id = ? AND last_step < ?", [step, user._id, step]))
      .affectedRows === 1;

  if (!accepted) throw httpError(400, "That code is not right. Wait for a new one and try again.");
  await clearAttempts(attempts);

  res.json({
    message: "Admin login successful",
    token: jwt.sign({ userId: user._id, otp: true }, JWT_SECRET, { expiresIn: "12h" }),
    user: { id: user._id, email: user.email, role: user.role, isApproved: user.isApproved },
  });
};

module.exports = { startLogin, finishLogin };
