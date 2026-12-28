const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { Readable } = require("stream");
const { httpError } = require("./validate");

// Photos, logos and resumes. They are kept in a private Vercel Blob store when one is
// connected, and in a folder otherwise. The database holds "/uploads/<folder>/<name>" either way.

const uploadsDir = path.resolve(process.env.UPLOADS_DIR || path.join(__dirname, "../uploads"));
const useBlob = Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
const blob = useBlob && require("@vercel/blob");

const keyOf = (stored) => stored.replace(/^\/uploads\//, "");

async function saveFile(folder, extension, { buffer, mimetype }) {
  // The disk of a Vercel server is emptied, so a file saved there would be lost.
  if (process.env.VERCEL && !useBlob) throw httpError(503, "Files cannot be uploaded yet. Connect a Blob store to this site first.");

  const key = `${folder}/${crypto.randomUUID()}${extension}`;
  if (useBlob) {
    await blob.put(key, buffer, { access: "private", contentType: mimetype });
  } else {
    await fs.promises.mkdir(path.join(uploadsDir, folder), { recursive: true });
    await fs.promises.writeFile(path.join(uploadsDir, key), buffer);
  }
  return `/uploads/${key}`;
}

async function removeFile(stored) {
  if (!stored) return;
  try {
    if (useBlob) await blob.del(keyOf(stored));
    else await fs.promises.rm(path.join(uploadsDir, keyOf(stored)), { force: true });
  } catch (error) {
    console.error("Old file not removed:", error.message); // the change itself is already saved
  }
}

// `stored` must come from the database or from a checked name. Check who may see it first.
async function sendFile(res, stored, { type, cache }) {
  const key = keyOf(stored);
  let stream;
  if (useBlob) {
    const found = await blob.get(key, { access: "private" });
    stream = found?.statusCode === 200 && Readable.fromWeb(found.stream);
  } else {
    const file = await fs.promises.open(path.join(uploadsDir, key)).catch(() => null);
    stream = file?.createReadStream();
  }
  if (!stream) throw httpError(404, "File not found");

  res.set({ "Content-Type": type, "Cache-Control": cache, "X-Content-Type-Options": "nosniff" });
  stream.on("error", (error) => res.destroy(error));
  stream.pipe(res);
}

module.exports = { saveFile, removeFile, sendFile };
