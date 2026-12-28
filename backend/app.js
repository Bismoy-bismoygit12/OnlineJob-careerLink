const express = require("express");
const path = require("path");
const multer = require("multer");
const { headers } = require("./middleware/headers");
const { everyRequest } = require("./middleware/limit");
const { sendFile } = require("./utils/files");
const { httpError } = require("./utils/validate");
const { MAX_MB } = require("./utils/upload");

const app = express();

// Behind one proxy when hosted, so rate limits see the visitor's address.
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(headers);
// Answers hold personal details, so nothing between here and the browser may keep them.
app.use("/api", everyRequest, (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
app.use(express.json());

// Profile images and logos are public. Resumes and documents are only served by /api/resumes and /api/documents.
app.get("/uploads/:folder/:name", async (req, res) => {
  const { folder, name } = req.params;
  const type = { jpg: "image/jpeg", png: "image/png" }[/^[\w-]+\.(jpg|png)$/.exec(name)?.[1]];
  if (!["profiles", "logos"].includes(folder) || !type) throw httpError(404, "File not found");
  // A new picture gets a new name, so this one never changes.
  await sendFile(res, `/uploads/${folder}/${name}`, { type, cache: "public, max-age=86400, s-maxage=86400" });
});
app.use("/uploads", (req, res) => res.status(404).json({ message: "File not found" }));

app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/account", require("./routes/accountRoutes"));
app.use("/api/student", require("./routes/studentRoutes"));
app.use("/api/company", require("./routes/companyRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));
app.use("/api/resumes", require("./routes/resumeRoutes"));
app.use("/api/documents", require("./routes/documentRoutes"));
app.use("/api/interviews", require("./routes/interviewRoutes"));
app.use("/api", (req, res) => res.status(404).json({ message: "API route not found" }));

app.use(require("./pages"));
app.use((req, res) => res.status(404).json({ message: "Not found" }));

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({ message: `File is larger than ${MAX_MB} MB` });
  }
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ message: err.message });
  }
  if (err.code === "ENOENT") {
    console.error(err.message); // names a folder on the server
    return res.status(404).json({ message: "Not found" });
  }
  if ((err.status >= 400 && err.status < 500) || err.status === 503) {
    return res.status(err.status).json({ message: err.message });
  }
  console.error(err);
  res.status(500).json({ message: "Server error" });
});

module.exports = app;
