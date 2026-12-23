# ForgeHub Security Notes

## What Is Protected & How

| Area | Control | Where to Check |
|---|---|---|
| **Authentication** | `bcryptjs` password hashes (`select: false`), JWT verification with `tokenVersion` (`tv` claim) check, DB lookup in `protect` and Socket.IO auth checks existence & `status !== "suspended"` | `server/middleware/authMiddleware.js`, `server/sockets/auth.js`, `server/controllers/authController.js` |
| **Account lifecycle & tokens** | SHA-256 hashed, expiring, single-use email verification & password-reset tokens (`select: false`); generic forgot-password responses prevent email enumeration; zero-dependency console email adapter | `server/utils/tokenUtils.js`, `server/services/emailService.js`, `server/controllers/accountController.js` |
| **Authorization & RBAC** | `role` read from DB on every request; `requireOwner`, `requireMember`, `requireAdmin`; CLI-only admin promotion (`scripts/makeAdmin.js`) | `server/middleware/projectAccess.js`, `server/middleware/requireAdmin.js` |
| **Mass assignment** | Strict allow-list validators build fresh objects; ignore `role`, `owner`, `members`, `status`, `slug`, `likeCount`, `featured`, `tokenVersion`, `_id` | `server/utils/validators.js`, `accountValidators.js`, `projectValidators.js`, `showcaseValidators.js`, `reportValidators.js` |
| **IDOR** | Task & notification mutations scope queries by both `_id` and `project` / `recipient` | `server/controllers/taskController.js`, `notificationController.js` |
| **NoSQL & regex injection** | Non-string body/query operators rejected (`{ $ne: "" }`); admin prefix search escapes metacharacters with `escapeRegExp` | `server/utils/adminValidators.js`, `server/utils/escapeRegExp.js` |
| **XSS** | React escaping everywhere, zero `dangerouslySetInnerHTML`, plain-text notifications/reports/chat, `https://` URL checks | `client/src/components/chat/MessageBubble.jsx`, `client/src/utils/imageUrl.js` |
| **SSRF / Token leak** | GitHub client sends `Authorization` strictly to `https://api.github.com` with path checks & timeout | `server/services/githubClient.js` |
| **File uploads** | Memory storage, size caps (2 MB avatar, 4 MB banner & screenshot), real magic-byte detection (JPEG/PNG/WebP) | `server/utils/fileSignature.js`, `imageSignature.js`, `screenshotUpload.js`, `server/middleware/uploadMiddleware.js` |
| **Privacy & external links** | Public profile & discovery endpoints respect `privacy` flags (including `isDiscoverable` and blocking `location` filter probing when `showLocation` is false); LeetCode is link-only; GitHub pinned repos validated as `owner/repo` | `server/controllers/userController.js`, `server/controllers/developerController.js`, `server/utils/accountValidators.js` |
| **Project visibility & engagement** | Draft (`isPublished: false`) and `private` projects return `404` to non-members while legacy docs lacking flags remain public; `ProjectBookmark` is unique per `(project, user)`; `ProjectView` deduplicates per `(project, user, dayKey)` with 30-day TTL | `server/utils/matchingHelpers.js`, `server/models/ProjectBookmark.js`, `server/models/ProjectView.js`, `server/controllers/projectBookmarkController.js` |
| **Rate limiting** | `express-rate-limit` on `/api`, stricter on login/register; token buckets for chat, public showcase, reports, and admin | `server/app.js`, `server/middleware/publicRateLimit.js`, `server/routes/*` |
| **Secrets & logs** | Startup `validateEnv` never echoes values; `requestLogger` strips query strings; prod 5xx hides `err.message` and stack | `server/config/envSchema.js`, `utils/redact.js`, `middleware/errorMiddleware.js` |
| **Audit log** | Append-only `AuditLog` with no update or delete endpoints anywhere | `server/models/AuditLog.js`, `server/services/auditService.js` |

## Honest Known Limitations
- **JWT in `localStorage`:** Vulnerable to token theft if an XSS vulnerability were ever introduced (httpOnly cookies would reduce this risk). `tokenVersion` invalidation mitigates post-change/reset/logout-all reuse, though individual per-device token revocation lists are not implemented.
- **In-memory rate limits & Socket.IO presence:** Resets on server restart and works for a **single server instance** only (multi-instance scaling requires Redis).
- **Development console email delivery:** Verification and password-reset links are logged to the server console via `services/emailService.js`. An SMTP provider (e.g., Nodemailer/Resend) must be wired before production use; 2FA is not implemented.
- **GitHub linking is existence-only:** Confirms the username exists via public API and validates pinned repo slugs; does not prove ownership via OAuth (kept as a future upgrade).
- **LeetCode is link-only:** Stores a validated username and safe outbound link (`https://leetcode.com/u/<username>/`) without fetching unofficial APIs or claiming verification.
- **No automated deployment yet:** Runs locally only; no CSP or hosting headers configured yet.
