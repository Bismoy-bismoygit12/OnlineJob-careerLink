const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const express = require("express");
const { contentPolicy } = require("./middleware/headers");
const { httpError } = require("./utils/validate");

// `next build` writes the whole frontend here: one HTML file for each page, and the files the pages load
const folder = path.join(__dirname, "..", "frontend", "out");

// Next.js puts small scripts inside its pages. Only those exact ones may run, so each is named by its hash.
const scriptHashes = (html) =>
  [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(
    ([, code]) => `'sha256-${crypto.createHash("sha256").update(code).digest("base64")}'`
  );

// Read once, so a page and its hashes stay together while an update is being unpacked
function readPages() {
  const pages = new Map();
  if (!fs.existsSync(folder)) {
    console.warn("The website is not built, only the API works. Run: npm run build");
    return pages;
  }
  for (const file of fs.readdirSync(folder, { recursive: true })) {
    if (!file.endsWith(".html")) continue;
    const address = `/${file.slice(0, -".html".length).split(path.sep).join("/")}`;
    const html = fs.readFileSync(path.join(folder, file), "utf8");
    pages.set(address === "/index" ? "/" : address, { html, scripts: [...new Set(scriptHashes(html))] });
  }
  return pages;
}

const pages = readPages();
const router = express.Router();

async function sendPage(res, { html, scripts }) {
  res.set("Content-Security-Policy", await contentPolicy(scripts));
  res.set("Cache-Control", "no-cache").type("html").send(html);
}

// Links from before the move to Next.js
router.get("/interview/:id", (req, res) => res.redirect(`/interview?id=${encodeURIComponent(req.params.id)}`));

router.get("/*path", (req, res, next) => {
  if (/^\/admin(\/|$)/i.test(req.path)) res.set("X-Robots-Tag", "noindex");
  const page = pages.get(req.path.toLowerCase().replace(/(?<=.)\/$/, ""));
  return page ? sendPage(res, page) : next();
});
router.get("/", (req, res, next) => (pages.has("/") ? sendPage(res, pages.get("/")) : next()));

// These names change with their contents
router.use("/_next/static", express.static(path.join(folder, "_next", "static"), { immutable: true, maxAge: "1y", index: false }));
const files = express.static(folder, { index: false, redirect: false });
router.use((req, res, next) => (req.path.endsWith(".html") ? next() : files(req, res, next)));

// Every other address gets the page that leads home, except names of files that are not there
router.get("/*path", (req, res) => {
  if (req.path.startsWith("/_next/") || /\.\w+$/.test(req.path) || !pages.has("/404")) throw httpError(404, "Not found");
  return sendPage(res.status(404), pages.get("/404"));
});

module.exports = router;
