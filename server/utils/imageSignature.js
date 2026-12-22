import { detectImageMimeType } from "./fileSignature.js";

const MIME_TO_TYPE = {
  "image/jpeg": "jpeg",
  "image/png": "png",
  "image/webp": "webp",
};

/**
 * Inspect leading magic bytes of a Buffer and return "jpeg", "png", "webp", or null.
 * Reuses utils/fileSignature.js so byte-signature rules live in one place.
 */
export function detectImageType(buffer) {
  const mime = detectImageMimeType(buffer);
  return mime ? MIME_TO_TYPE[mime] || null : null;
}
