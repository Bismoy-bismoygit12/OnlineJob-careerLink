const nodemailer = require("nodemailer");

// Every way CareerLink can send an email. The admin panel builds its form from `fields`.
// To add a provider, add an entry here; nothing else needs to change.
// send(config, { from: { name, email }, to, subject, text, html }) throws when the email is not accepted.

const TIMEOUT = 15000;

async function post(url, { headers, json, body }) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "User-Agent": "CareerLink", Accept: "application/json", ...(json && { "Content-Type": "application/json" }), ...headers },
    body: json ? JSON.stringify(json) : body,
    signal: AbortSignal.timeout(TIMEOUT),
  });
  const answer = await response.text();
  if (response.ok) return answer;

  let data;
  try {
    data = JSON.parse(answer);
  } catch {
    data = {};
  }
  const first = data.errors?.[0] ?? data.Messages?.[0]?.Errors?.[0];
  const reason = data.message || data.Message || data.ErrorMessage || first?.message || first?.ErrorMessage;
  throw new Error(`${response.status}${reason ? `: ${reason}` : ""}`);
}

const basic = (user, password) => `Basic ${Buffer.from(`${user}:${password}`).toString("base64")}`;
const address = ({ name, email }) => `"${name.replace(/["\\]/g, "")}" <${email}>`;

async function smtp({ host, port, user, pass }, { from, ...message }) {
  const transport = nodemailer.createTransport({
    host,
    port,
    secure: port === 465, // other ports start plain and must switch to TLS
    requireTLS: port !== 465,
    auth: user ? { user, pass } : undefined,
    connectionTimeout: TIMEOUT,
    greetingTimeout: TIMEOUT,
    socketTimeout: TIMEOUT,
  });
  try {
    await transport.sendMail({ ...message, from: { name: from.name, address: from.email } });
  } finally {
    transport.close();
  }
}

const apiKey = { name: "apiKey", label: "API key", secret: true };

module.exports = {
  smtp: {
    label: "Custom SMTP",
    note: "Works with any email service or hosting that gives you SMTP details. Port 465 or 587.",
    fields: [
      { name: "host", label: "SMTP host" },
      { name: "port", label: "Port", type: "number", value: 587 },
      { name: "user", label: "Username" },
      { name: "pass", label: "Password", secret: true },
    ],
    send: smtp,
  },
  gmail: {
    label: "Gmail",
    note: "Needs 2-Step Verification on the Google account and an app password, not the normal password.",
    fields: [
      { name: "user", label: "Gmail address" },
      { name: "pass", label: "App password", secret: true },
    ],
    send: ({ user, pass }, message) => smtp({ host: "smtp.gmail.com", port: 465, user, pass: pass.replace(/\s/g, "") }, message),
  },
  brevo: {
    label: "Brevo",
    note: "The sender address must be verified in Brevo. Use an API key, not the SMTP key.",
    fields: [apiKey],
    send: ({ apiKey }, { from, to, subject, text, html }) =>
      post("https://api.brevo.com/v3/smtp/email", {
        headers: { "api-key": apiKey },
        json: { sender: from, to: [{ email: to }], subject, textContent: text, htmlContent: html },
      }),
  },
  resend: {
    label: "Resend",
    note: "The sender address must be on a domain verified in Resend.",
    fields: [apiKey],
    send: ({ apiKey }, { from, to, subject, text, html }) =>
      post("https://api.resend.com/emails", {
        headers: { Authorization: `Bearer ${apiKey}` },
        json: { from: address(from), to: [to], subject, text, html },
      }),
  },
  sendgrid: {
    label: "SendGrid",
    note: "The sender address or its domain must be verified in SendGrid.",
    fields: [apiKey],
    send: ({ apiKey }, { from, to, subject, text, html }) =>
      post("https://api.sendgrid.com/v3/mail/send", {
        headers: { Authorization: `Bearer ${apiKey}` },
        json: {
          personalizations: [{ to: [{ email: to }] }],
          from,
          subject,
          content: [
            { type: "text/plain", value: text },
            { type: "text/html", value: html },
          ],
        },
      }),
  },
  mailgun: {
    label: "Mailgun",
    note: "Use the sending domain exactly as it is named in Mailgun.",
    fields: [
      { name: "domain", label: "Sending domain" },
      { name: "region", label: "Region", options: ["US", "EU"] },
      apiKey,
    ],
    send: ({ domain, region, apiKey }, { from, to, subject, text, html }) =>
      post(`https://api${region === "EU" ? ".eu" : ""}.mailgun.net/v3/${encodeURIComponent(domain)}/messages`, {
        headers: { Authorization: basic("api", apiKey) },
        body: new URLSearchParams({ from: address(from), to, subject, text, html }),
      }),
  },
  mailjet: {
    label: "Mailjet",
    note: "The sender address must be validated in Mailjet.",
    fields: [
      { name: "publicKey", label: "API key" },
      { name: "privateKey", label: "Secret key", secret: true },
    ],
    send: ({ publicKey, privateKey }, { from, to, subject, text, html }) =>
      post("https://api.mailjet.com/v3.1/send", {
        headers: { Authorization: basic(publicKey, privateKey) },
        json: {
          Messages: [{ From: { Email: from.email, Name: from.name }, To: [{ Email: to }], Subject: subject, TextPart: text, HTMLPart: html }],
        },
      }),
  },
  postmark: {
    label: "Postmark",
    note: "Use the server API token. The sender address must be confirmed in Postmark.",
    fields: [{ name: "token", label: "Server API token", secret: true }],
    send: ({ token }, { from, to, subject, text, html }) =>
      post("https://api.postmarkapp.com/email", {
        headers: { "X-Postmark-Server-Token": token },
        json: { From: address(from), To: to, Subject: subject, TextBody: text, HtmlBody: html },
      }),
  },
};
