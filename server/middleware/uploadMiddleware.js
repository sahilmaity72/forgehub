import multer from "multer";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  hasValidImageSignature,
} from "../utils/fileSignature.js";

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.mimetype)) {
      return cb(new Error("Only JPG, PNG or WebP images are allowed"));
    }
    cb(null, true);
  },
});

export function handleAvatarUpload(req, res, next) {
  upload.single("avatar")(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ message: "File too large (max 2 MB)" });
      }
      if (err.code === "LIMIT_FILE_COUNT") {
        return res.status(400).json({ message: "Only one image file is allowed" });
      }
      return res.status(400).json({ message: err.message });
    }

    if (err) {
      return res.status(400).json({ message: err.message });
    }

    if (!req.file || !Buffer.isBuffer(req.file.buffer) || req.file.buffer.length === 0) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    // Verify actual file magic bytes match the declared MIME type to block spoofing.
    if (!hasValidImageSignature(req.file.buffer, req.file.mimetype)) {
      req.file.buffer = Buffer.alloc(0);
      return res
        .status(400)
        .json({ message: "Invalid image file content (expected JPG, PNG, or WebP)" });
    }

    next();
  });
}

const bannerUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.mimetype)) {
      return cb(new Error("Only JPG, PNG or WebP images are allowed"));
    }
    cb(null, true);
  },
});

export function handleBannerUpload(req, res, next) {
  bannerUpload.single("banner")(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ message: "Banner too large (max 4 MB)" });
      }
      return res.status(400).json({ message: err.message });
    }
    if (err) return res.status(400).json({ message: err.message });
    if (!req.file || !Buffer.isBuffer(req.file.buffer) || req.file.buffer.length === 0) {
      return res.status(400).json({ message: "No file uploaded" });
    }
    if (!hasValidImageSignature(req.file.buffer, req.file.mimetype)) {
      req.file.buffer = Buffer.alloc(0);
      return res
        .status(400)
        .json({ message: "Invalid image file content (expected JPG, PNG, or WebP)" });
    }
    next();
  });
}
