import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  detectImageMimeType,
  hasValidImageSignature,
} from "../utils/fileSignature.js";

const JPEG_HEADER = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const PNG_HEADER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00,
]);
const WEBP_HEADER = Buffer.concat([
  Buffer.from("RIFF", "ascii"),
  Buffer.from([0x24, 0x00, 0x00, 0x00]),
  Buffer.from("WEBP", "ascii"),
  Buffer.from("VP8 ", "ascii"),
]);

describe("fileSignature", () => {
  it("detects valid JPEG, PNG, and WebP magic bytes", () => {
    assert.equal(detectImageMimeType(JPEG_HEADER), "image/jpeg");
    assert.equal(detectImageMimeType(PNG_HEADER), "image/png");
    assert.equal(detectImageMimeType(WEBP_HEADER), "image/webp");
  });

  it("accepts files when signature matches declared MIME type", () => {
    assert.equal(hasValidImageSignature(JPEG_HEADER, "image/jpeg"), true);
    assert.equal(hasValidImageSignature(PNG_HEADER, "image/png"), true);
    assert.equal(hasValidImageSignature(WEBP_HEADER, "image/webp"), true);
  });

  it("rejects spoofed files (HTML/text claiming to be PNG or JPEG)", () => {
    const htmlPayload = Buffer.from("<html><script>alert(1)</script></html>");
    assert.equal(detectImageMimeType(htmlPayload), null);
    assert.equal(hasValidImageSignature(htmlPayload, "image/png"), false);
    assert.equal(hasValidImageSignature(htmlPayload, "image/jpeg"), false);
  });

  it("rejects mismatched signature and declared MIME type", () => {
    assert.equal(hasValidImageSignature(JPEG_HEADER, "image/png"), false);
    assert.equal(hasValidImageSignature(PNG_HEADER, "image/webp"), false);
    assert.equal(hasValidImageSignature(WEBP_HEADER, "image/jpeg"), false);
  });

  it("rejects empty, short, or non-Buffer inputs", () => {
    assert.equal(detectImageMimeType(Buffer.alloc(0)), null);
    assert.equal(detectImageMimeType(Buffer.from([0xff, 0xd8])), null);
    assert.equal(detectImageMimeType("not-a-buffer"), null);
  });
});
