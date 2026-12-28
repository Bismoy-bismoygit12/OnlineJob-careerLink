require("dotenv").config({ quiet: true });

const express = require("express");
const path = require("path");
const multer = require("multer");
const { connectDB } = require("./db");
const ensureAdmin = require("./utils/ensureAdmin");
const { uploadsDir } = require("./utils/upload");

const app = express();

// Behind one proxy on Railway, so rate limits see the visitor's address.
app.set("trust proxy", 1);
app.use(express.json());

// Profile images and logos are public. Resumes are only served by /api/resumes.
app.use("/uploads/profiles", express.static(path.join(uploadsDir, "profiles")));
app.use("/uploads/logos", express.static(path.join(uploadsDir, "logos")));
app.use("/uploads", (req, res) => res.status(404).json({ message: "File not found" }));

app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/student", require("./routes/studentRoutes"));
app.use("/api/company", require("./routes/companyRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));
app.use("/api/resumes", require("./routes/resumeRoutes"));
app.use("/api", (req, res) => res.status(404).json({ message: "API route not found" }));

// React build
const buildPath = path.join(__dirname, "..", "frontend", "build");
// The admin panel is a page of its own, so the public site never loads its code.
app.get(["/admin", "/admin/*path"], (req, res) => {
  res.set({ "X-Robots-Tag": "noindex", "X-Frame-Options": "DENY" });
  res.sendFile(path.join(buildPath, "admin", "index.html"));
});
app.use(express.static(buildPath));
app.use((req, res) => res.sendFile(path.join(buildPath, "index.html")));

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({ message: "File is larger than 5 MB" });
  }
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ message: err.message });
  }
  if ((err.status >= 400 && err.status < 500) || err.status === 503) {
    return res.status(err.status).json({ message: err.message });
  }
  console.error(err);
  res.status(500).json({ message: "Server error" });
});

const PORT = process.env.PORT || 3000;

connectDB()
  .then(ensureAdmin)
  .then(() => app.listen(PORT, () => console.log(`Server running on port ${PORT}`)))
  .catch((error) => {
    console.error("Could not start:", error.code === "ECONNREFUSED" ? "MySQL is not running at that address" : error.message);
    process.exit(1);
  });
