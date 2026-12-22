import multer from "multer";
import { detectImageType } from "../utils/imageSignature.js";

const MAX_SCREENSHOT_SIZE = 4 * 1024 * 1024; // 4 MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SCREENSHOT_SIZE, files: 1 },
});

export function handleScreenshotUpload(req, res, next) {
  upload.single("screenshot")(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ message: "File too large (max 4 MB)" });
      }
      if (err.code === "LIMIT_FILE_COUNT") {
        return res.status(400).json({ message: "Only one screenshot is allowed per upload" });
      }
      return res.status(400).json({ message: err.message });
    }

    if (err) {
      return res.status(400).json({ message: err.message });
    }

    if (!req.file || !Buffer.isBuffer(req.file.buffer) || req.file.buffer.length === 0) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    // Check ACTUAL magic bytes regardless of declared Content-Type or filename extension.
    const detected = detectImageType(req.file.buffer);
    if (!detected) {
      req.file.buffer = Buffer.alloc(0);
      return res
        .status(400)
        .json({ message: "Only JPG, PNG or WebP images are allowed" });
    }

    next();
  });
}
