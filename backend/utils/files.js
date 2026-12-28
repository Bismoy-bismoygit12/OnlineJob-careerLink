const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { httpError } = require("./validate");

// Photos, logos, resumes and documents, kept in a folder. The database holds "/uploads/<folder>/<name>" for each.

// Railway names the folder of an attached volume. Without one, its disk is emptied on every deploy.
const { UPLOADS_DIR, RAILWAY_VOLUME_MOUNT_PATH, RAILWAY_ENVIRONMENT_NAME } = process.env;
const uploadsDir = path.resolve(
  UPLOADS_DIR || (RAILWAY_VOLUME_MOUNT_PATH ? path.join(RAILWAY_VOLUME_MOUNT_PATH, "uploads") : path.join(__dirname, "../uploads"))
);
if (RAILWAY_ENVIRONMENT_NAME && !RAILWAY_VOLUME_MOUNT_PATH) {
  console.warn("No volume is attached: photos and resumes will be lost on the next deploy");
}

const keyOf = (stored) => stored.replace(/^\/uploads\//, "");

async function saveFile(folder, extension, buffer) {
  const key = `${folder}/${crypto.randomUUID()}${extension}`;
  await fs.promises.mkdir(path.join(uploadsDir, folder), { recursive: true });
  await fs.promises.writeFile(path.join(uploadsDir, key), buffer);
  return `/uploads/${key}`;
}

async function removeFile(stored) {
  if (!stored) return;
  try {
    await fs.promises.rm(path.join(uploadsDir, keyOf(stored)), { force: true });
  } catch (error) {
    console.error("Old file not removed:", error.message); // the change itself is already saved
  }
}

// `stored` must come from the database or from a checked name. Check who may see it first.
async function sendFile(res, stored, { type, cache }) {
  const file = await fs.promises.readFile(path.join(uploadsDir, keyOf(stored))).catch(() => null);
  if (!file) throw httpError(404, "File not found");
  res.set({ "Content-Type": type, "Cache-Control": cache, "X-Content-Type-Options": "nosniff" });
  res.send(file);
}

module.exports = { saveFile, removeFile, sendFile };
