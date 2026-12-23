# ForgeHub API Reference

All endpoints return JSON errors shaped as `{ "message": "..." }`. Authenticated routes require `Authorization: Bearer <token>`.

## Health
| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Liveness check (`{ status: "ok", uptimeSec }`) |
| GET | `/api/health/ready` | Public | Readiness check (MongoDB connected + 2s ping) |

## Auth (`/api/auth`)
| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public (RL) | Register account (optional `username`, sends verification token) |
| POST | `/api/auth/login` | Public (RL) | Verify email or username (`identifier` or `email`) & suspension, issue JWT w/ `tv` |
| GET | `/api/auth/me` | User | Fetch current authenticated user (full safe profile + `emailVerified` + `profileCompleteness`) |
| POST | `/api/auth/verify-email` | Public (RL) | Consume single-use verification token |
| POST | `/api/auth/resend-verification` | User (RL) | Issue fresh verification token for current user |
| POST | `/api/auth/forgot-password` | Public (RL) | Generic response; sends single-use reset token if account exists |
| POST | `/api/auth/reset-password` | Public (RL) | Consume reset token, update password, increment `tokenVersion` |

## Users (`/api/users`)
| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/users/me` | User | Get full profile + `profileCompleteness` |
| PATCH | `/api/users/me` | User | Allow-listed partial profile update (extended fields, `skillDetails`, `pinnedRepos`, `leetcodeUsername`, `privacy`) |
| DELETE | `/api/users/me` | User | Delete account (requires current password + `confirm: "DELETE"`; last-admin guard; cascades owned projects) |
| POST | `/api/users/me/avatar` | User | Upload JPG/PNG/WebP avatar (max 2 MB, magic bytes) |
| DELETE | `/api/users/me/avatar` | User | Remove Cloudinary avatar |
| POST | `/api/users/me/banner` | User | Upload JPG/PNG/WebP banner (max 4 MB, magic bytes) |
| DELETE | `/api/users/me/banner` | User | Remove Cloudinary banner |
| PUT | `/api/users/me/github` | User | Verify & link GitHub username |
| DELETE | `/api/users/me/github` | User | Unlink GitHub username & clear `pinnedRepos` |
| GET | `/api/users/me/notification-preferences` | User | Read notification mute settings |
| PUT | `/api/users/me/notification-preferences` | User | Update notification mute settings |
| POST | `/api/users/me/change-password` | User | Verify current password, update hash, increment `tokenVersion`, return fresh JWT |
| PATCH | `/api/users/me/email` | User | Verify current password, update email, reset `emailVerified`, send verification link |
| PATCH | `/api/users/me/username` | User | Set, change, or clear unique handle |
| POST | `/api/users/me/logout-all` | User | Increment `tokenVersion` & disconnect active sockets |
| GET | `/api/users` | User | Discover active, discoverable developers (search, skills, interests, level, availability, privacy-safe `location`, opt-in `collabPreferences`) |
| GET | `/api/users/u/:username` | User | Public developer profile by username (privacy-filtered + `completedShowcases`) |
| GET | `/api/users/:id` | User | Public developer profile by ID (privacy-filtered + `completedShowcases`) |

## Projects, Teams, Tasks, Chat & Showcase Owner (`/api/projects`)
| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/projects/mine` | User | Projects where user is owner or member (includes drafts & private owned/joined projects) |
| GET | `/api/projects/recommended` | User | Best-matching public recruiting projects with open slots (Phase 3 40/25/15/10/10 + `reasons[]`) |
| GET | `/api/projects/trending` | User | Time-decayed trending public/published projects (views, bookmarks, requests, members) |
| GET | `/api/projects/bookmarks/mine` | User | Paginated saved projects (skips deleted or inaccessible projects) |
| GET | `/api/projects` | User | Public/published discovery: partial search, filters, sort (`newest`, `trending`, `match`, `popular`, `oldest`), paginate |
| POST | `/api/projects` | User | Create project (`owner`, `members`, `slug` server-controlled; supports drafts & `visibility`) |
| GET | `/api/projects/:id` | User | Project detail (404 for private/draft non-members), deduplicated daily view tracking, `compatibility` (50/20/15/15) & `match` (40/25/15/10/10) |
| PATCH | `/api/projects/:id` | Owner | Update project (atomic `maxTeamSize` guard) |
| DELETE | `/api/projects/:id` | Owner | Delete project & shared cascade cleanup (incl. bookmarks & views) |
| PUT / DELETE | `/api/projects/:id/bookmark` | User | Idempotent project bookmark / unbookmark (accurate `bookmarkCount`) |
| POST | `/api/projects/:id/publish` | Owner | Publish a draft project |
| POST | `/api/projects/:id/unpublish` | Owner | Move project back to draft |
| GET | `/api/projects/:id/recommended-developers` | Member | Recommend eligible non-member developers filling team skill gaps |
| POST | `/api/projects/:id/requests` | User | Submit join request |
| GET | `/api/projects/:id/requests` | Owner | Paginated join requests |
| GET | `/api/projects/:id/team` | Member | Team roster & roles |
| PATCH | `/api/projects/:id/team/:userId/role` | Owner / Self | Update member role |
| DELETE | `/api/projects/:id/team/:userId` | Owner / Self | Remove or leave team (unassigns tasks) |
| GET | `/api/projects/:id/tasks/stats` | Member | Task summary counts & per-assignee stats |
| GET | `/api/projects/:id/tasks` | Member | List & filter tasks |
| POST | `/api/projects/:id/tasks` | Member | Create task (max 300/project) |
| PATCH | `/api/projects/:id/tasks/:taskId/move` | Member | Position-gap column reorder |
| PATCH | `/api/projects/:id/tasks/:taskId` | Member | Update task (IDOR-scoped) |
| DELETE | `/api/projects/:id/tasks/:taskId` | Owner / Creator | Delete task |
| GET | `/api/projects/:id/messages` | Member | Paginated chat history |
| GET | `/api/projects/:id/github` | User | Cached GitHub repo stats & languages |
| PUT | `/api/projects/:id/github` | Owner | Verify & connect GitHub repo |
| DELETE | `/api/projects/:id/github` | Owner | Disconnect GitHub repo |
| GET | `/api/projects/:id/showcase` | Owner | Read draft/published/hidden showcase + checklist |
| PUT | `/api/projects/:id/showcase` | Owner | Create or update showcase draft |
| DELETE | `/api/projects/:id/showcase` | Owner | Delete showcase & children |
| POST | `/api/projects/:id/showcase/publish` | Owner | Publish when checklist ready |
| POST | `/api/projects/:id/showcase/unpublish` | Owner | Return published showcase to draft |
| PATCH | `/api/projects/:id/showcase/visibility` | Member | Toggle own public credit visibility |
| POST | `/api/projects/:id/showcase/screenshots` | Owner | Upload screenshot (max 6, 4 MB, magic bytes) |
| PUT | `/api/projects/:id/showcase/screenshots/order` | Owner | Reorder screenshots |
| PATCH | `/api/projects/:id/showcase/screenshots/:shotId` | Owner | Edit alt text & caption |
| DELETE | `/api/projects/:id/showcase/screenshots/:shotId` | Owner | Delete screenshot |

## Requests (`/api/requests`) & Tasks (`/api/tasks`)
| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/requests/mine` | User | Paginated requests sent by user |
| GET | `/api/requests/pending-count` | User | Pending count across owned projects |
| PATCH | `/api/requests/:id/withdraw` | Applicant | Withdraw pending request |
| PATCH | `/api/requests/:id/accept` | Owner | Atomic accept + `claimSlot` |
| PATCH | `/api/requests/:id/reject` | Owner | Reject request with optional note |
| GET | `/api/tasks/mine` | User | User's incomplete assigned tasks |

## GitHub (`/api/github`) & Notifications (`/api/notifications`)
| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/github/users/:username` | User | Cached GitHub profile & repos |
| GET | `/api/notifications` | User | Cursor-paginated notifications + unread count |
| GET | `/api/notifications/unread-count` | User | Capped unread count |
| PATCH | `/api/notifications/read-all` | User | Mark matching notifications read |
| PATCH | `/api/notifications/:id/read` | User | Mark single notification read |
| DELETE | `/api/notifications/:id` | User | Delete notification |

## Public Showcase (`/api/showcase`) & Reports (`/api/reports`)
| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/showcase/featured` | Public | Featured published showcases |
| GET | `/api/showcase` | Public | Search, filter, sort, paginate published showcases |
| GET | `/api/showcase/:slug` | Public (opt auth) | Published showcase detail (404 otherwise) |
| GET | `/api/showcase/state` | User | Personal `liked[]` / `bookmarked[]` flags |
| GET | `/api/showcase/bookmarks/mine` | User | Paginated saved showcases |
| PUT / DELETE | `/api/showcase/:slug/like` | User | Idempotent like / unlike |
| PUT / DELETE | `/api/showcase/:slug/bookmark` | User | Idempotent bookmark / unbookmark |
| POST | `/api/reports` | User (RL) | File report (10/hour; generic confirmation) |

## Admin (`/api/admin` — `protect` + `requireAdmin` + 120 req/min RL)
| Method | Path | Purpose |
|---|---|---|
| GET | `/api/admin/stats` | Cached (60s) counts, 30-day UTC series, distributions |
| GET | `/api/admin/audit` | Cursor-paginated read-only audit log |
| GET | `/api/admin/users` | Paginated user list (escaped prefix search) |
| GET | `/api/admin/users/:id` | User summary counts |
| POST | `/api/admin/users/:id/suspend` | Suspend non-admin user + disconnect sockets |
| POST | `/api/admin/users/:id/unsuspend` | Restore suspended account |
| GET | `/api/admin/reports` | Open/resolved report queue |
| GET | `/api/admin/reports/:id` | Report snapshot + current target + sibling count |
| POST | `/api/admin/reports/:id/resolve` | Atomic resolve + optional `applyToAll` + audit |
| GET | `/api/admin/showcases` | List all showcases (admin mapper) |
| POST | `/api/admin/showcases/:id/hide` | Hide showcase + store `statusBeforeHide` + notify owner |
| POST | `/api/admin/showcases/:id/restore` | Restore hidden showcase + notify owner |
| POST | `/api/admin/showcases/:id/feature` | Feature published showcase (cap 12) |
| POST | `/api/admin/showcases/:id/unfeature` | Remove featured flag |
| GET | `/api/admin/projects` | List projects (no private workspace data) |
| DELETE | `/api/admin/projects/:id` | Delete project + cascade + audit |
