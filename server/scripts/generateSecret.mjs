import crypto from "node:crypto";

// Prints a single 48-byte random base64url secret for JWT_SECRET and nothing else.
console.log(crypto.randomBytes(48).toString("base64url"));
