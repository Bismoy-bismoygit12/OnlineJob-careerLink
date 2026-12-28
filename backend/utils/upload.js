const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Create uploads directory if it doesn't exist
// Railway names the folder of an attached volume. Without one, its disk is emptied on every deploy.
const { UPLOADS_DIR, RAILWAY_VOLUME_MOUNT_PATH, RAILWAY_ENVIRONMENT_NAME } = process.env;
const uploadsDir = path.resolve(
  UPLOADS_DIR || (RAILWAY_VOLUME_MOUNT_PATH ? path.join(RAILWAY_VOLUME_MOUNT_PATH, "uploads") : path.join(__dirname, "../uploads"))
);
if (RAILWAY_ENVIRONMENT_NAME && !RAILWAY_VOLUME_MOUNT_PATH) {
  console.warn("No volume is attached: photos and resumes will be lost on the next deploy");
}
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Storage configuration
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    let uploadPath = uploadsDir;
    
    if (file.fieldname === "profileImage") {
      uploadPath = path.join(uploadsDir, "profiles");
    } else if (file.fieldname === "logo") {
      uploadPath = path.join(uploadsDir, "logos");
    } else if (file.fieldname === "resume") {
      uploadPath = path.join(uploadsDir, "resumes");
    }
    
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + "-" + uniqueSuffix + extensions[file.mimetype]);
  },
});

// The extension comes from the checked type, never from the uploaded name.
const extensions = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "application/pdf": ".pdf",
};

// Turns a stored "/uploads/..." value into its path on disk
const filePath = (stored) => path.join(uploadsDir, stored.replace(/^\/uploads\//, ""));

const removeFile = (stored) => {
  if (stored) fs.rmSync(filePath(stored), { force: true });
};

// File filter
const fileFilter = (req, file, cb) => {
  const allowedMimes = {
    "profileImage": ["image/jpeg", "image/jpg", "image/png"],
    "logo": ["image/jpeg", "image/jpg", "image/png"],
    "resume": ["application/pdf"],
  };

  const allowedTypes = allowedMimes[file.fieldname] || [];
  
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    const error = new Error(`Invalid file type. Allowed types: ${allowedTypes.join(", ")}`);
    error.status = 400;
    cb(error, false);
  }
};

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },
  fileFilter: fileFilter,
});

module.exports = { upload, uploadsDir, filePath, removeFile };

