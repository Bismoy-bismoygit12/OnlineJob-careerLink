const multer = require("multer");
const { httpError } = require("./validate");
const { saveFile } = require("./files");

// frontend/src/api.js checks the same size before sending.
const MAX_MB = 5;

// The extension comes from the checked type, never from the uploaded name.
const image = { "image/jpeg": ".jpg", "image/png": ".png" };
const kinds = {
  profileImage: { folder: "profiles", types: image },
  logo: { folder: "logos", types: image },
  resume: { folder: "resumes", types: { "application/pdf": ".pdf" } },
  document: { folder: "documents", types: { "application/pdf": ".pdf", ...image } },
};

// Reads one file from the form and saves it. The handler finds its address in req.savedFile.
// `check` runs before anything is saved and may throw.
const upload = (field, check) => {
  const { folder, types } = kinds[field];
  const read = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_MB * 1024 * 1024 },
    fileFilter: (req, file, done) =>
      types[file.mimetype] ? done(null, true) : done(httpError(400, `Invalid file type. Allowed types: ${Object.keys(types).join(", ")}`)),
  }).single(field);

  const save = async (req, res, next) => {
    if (!req.file) throw httpError(400, "No file uploaded");
    await check?.(req);
    req.savedFile = await saveFile(folder, types[req.file.mimetype], req.file.buffer);
    next();
  };
  return [read, save];
};

module.exports = { upload, MAX_MB };
