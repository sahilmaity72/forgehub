# ForgeHub Security Notes

## What Is Protected & How

| Area | Control | Where to Check |
|---|---|---|
| **Authentication** | `bcryptjs` password hashes (`select: false`), JWT verification, DB lookup in `protect` checks existence & `status !== "suspended"` | `server/middleware/authMiddleware.js`, `server/controllers/authController.js` |
| **Authorization & RBAC** | `role` read from DB on every request; `requireOwner`, `requireMember`, `requireAdmin`; CLI-only admin promotion (`scripts/makeAdmin.js`) | `server/middleware/projectAccess.js`, `server/middleware/requireAdmin.js` |
| **Mass assignment** | Strict allow-list validators build fresh objects; ignore `role`, `owner`, `members`, `status`, `slug`, `likeCount`, `featured`, `_id` | `server/utils/validators.js`, `projectValidators.js`, `showcaseValidators.js`, `reportValidators.js` |
| **IDOR** | Task & notification mutations scope queries by both `_id` and `project` / `recipient` | `server/controllers/taskController.js`, `notificationController.js` |
| **NoSQL & regex injection** | Non-string body/query operators rejected (`{ $ne: "" }`); admin prefix search escapes metacharacters with `escapeRegExp` | `server/utils/adminValidators.js`, `server/utils/escapeRegExp.js` |
| **XSS** | React escaping everywhere, zero `dangerouslySetInnerHTML`, plain-text notifications/reports/chat, `https://` URL checks | `client/src/components/chat/MessageBubble.jsx`, `client/src/utils/imageUrl.js` |
| **SSRF / Token leak** | GitHub client sends `Authorization` strictly to `https://api.github.com` with path checks & timeout | `server/services/githubClient.js` |
| **File uploads** | Memory storage, size caps (2 MB avatar, 4 MB screenshot), real magic-byte detection (JPEG/PNG/WebP) | `server/utils/fileSignature.js`, `imageSignature.js`, `screenshotUpload.js` |
| **Rate limiting** | `express-rate-limit` on `/api`, stricter on login/register; token buckets for chat, public showcase, reports, and admin | `server/app.js`, `server/middleware/publicRateLimit.js`, `server/routes/*` |
| **Secrets & logs** | Startup `validateEnv` never echoes values; `requestLogger` strips query strings; prod 5xx hides `err.message` and stack | `server/config/envSchema.js`, `utils/redact.js`, `middleware/errorMiddleware.js` |
| **Audit log** | Append-only `AuditLog` with no update or delete endpoints anywhere | `server/models/AuditLog.js`, `server/services/auditService.js` |

## Honest Known Limitations
- **JWT in `localStorage`:** Vulnerable to token theft if an XSS vulnerability were ever introduced (httpOnly cookies would reduce this risk).
- **In-memory rate limits & Socket.IO presence:** Resets on server restart and works for a **single server instance** only (multi-instance scaling requires Redis).
- **Missing account lifecycle flows:** No email verification, password reset, or 2FA yet.
- **No token revocation list:** Existing JWTs remain valid until expiry unless the user is deleted or suspended (suspension takes effect immediately via DB check).
- **GitHub linking is existence-only:** Confirms the username exists via API; does not prove ownership via OAuth.
- **No automated deployment yet:** Runs locally only; no CSP or hosting headers configured yet.
