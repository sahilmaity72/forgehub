// Pure magic-byte validation for uploaded avatar images.
// Protects against MIME-type spoofing (e.g. renaming an HTML/JS file to .png).

const SIGNATURES = {
  "image/jpeg": (buf) =>
    buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff,
  "image/png": (buf) =>
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a,
  "image/webp": (buf) =>
    buf.length >= 12 &&
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WEBP",
};

export const ALLOWED_IMAGE_MIME_TYPES = Object.keys(SIGNATURES);

/**
 * Detect the real image MIME type from a file's leading magic bytes.
 * Returns null if the buffer is missing, too short, or not JPEG/PNG/WebP.
 */
export function detectImageMimeType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 3) return null;

  for (const [mimeType, matcher] of Object.entries(SIGNATURES)) {
    if (matcher(buffer)) return mimeType;
  }

  return null;
}

/**
 * Return true only when the file's actual magic bytes match an allowed image
 * format AND match the declared Content-Type MIME header.
 */
export function hasValidImageSignature(buffer, declaredMimeType) {
  const detected = detectImageMimeType(buffer);
  if (!detected) return false;
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(declaredMimeType)) return false;
  return detected === declaredMimeType;
}
