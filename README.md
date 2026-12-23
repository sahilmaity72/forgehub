# ForgeHub

**Developer Team Formation & Project Collaboration Platform**

Developers often have ideas but struggle to find teammates with complementary skills. ForgeHub helps developers discover projects, match with compatible teams, manage join requests, collaborate on a Kanban board and live chat, link GitHub stats, receive real-time notifications, showcase completed builds, and moderate content safely from an admin panel.

> **Status: runs locally, not deployed yet.**

## Screenshots

- `[SCREENSHOT: home page]`
- `[SCREENSHOT: dashboard]`
- `[SCREENSHOT: projects discovery & match badges]`
- `[SCREENSHOT: team workspace kanban & chat]`
- `[SCREENSHOT: public showcase gallery]`
- `[SCREENSHOT: admin dashboard]`

## Features (Phases 1–13)

- **Auth & Security:** Register, login, JWT session restore (`protect` reads `role` & `status` from MongoDB), bcryptjs hashing, Helmet, CORS allow-list (`CLIENT_URL`), rate limiting, startup env validation (`config/envSchema.js`), log redaction (`X-Request-Id`), liveness & readiness probes.
- **Developer Profiles:** Editable bio, skills/interests (lowercased for matching), experience level, availability, previous projects, Cloudinary avatar upload with magic-byte checks, public developer profiles.
- **Projects & Smart Matching:** Full CRUD, search/filter/sort/pagination, owner-only edits/deletes with atomic `maxTeamSize` guard, pure rule-based compatibility scorer (`skills 50%`, `interests 20%`, `experience 15%`, `availability 15%`).
- **Collaboration & Teams:** Join requests with partial unique pending index, atomic `claimSlot` team admission + compensation rollback, roles, member removal (auto-unassigns tasks).
- **Task Management:** Kanban board (`To Do`, `In Progress`, `Completed`) with `@dnd-kit`, keyboard fallback, UTC date-only due dates, position-gap ordering + auto-rebalance, 300-task cap, stats overview.
- **Real-Time Chat:** Socket.IO room auth & membership checks, live presence, typing indicators, MongoDB persistence with `clientId` idempotency, token-bucket message rate limiting.
- **GitHub Integration:** Read-only server-side proxy with ETag/`304` handling, Mongo TTL cache, stale fallback, language breakdown charts.
- **Notifications:** Fan-out-on-write rows, live Socket.IO nudge (`user:<id>`), unread chat aggregation, scheduled deadline job, per-category mute settings (unmutable `"system"` notices for moderation).
- **Public Showcase:** Public `/showcase` & `/showcase/:slug` (hard-coded `status: "published"`), separate viewer-state call for caching, idempotent `PUT`/`DELETE` likes & bookmarks, atomic 6-screenshot cap, native `<dialog>` gallery, member visibility toggle, drift repair script.
- **Admin & Moderation:** CLI-only admin promotion (`makeAdmin.js`), lazy-loaded `/admin/*` panel with `recharts` analytics, user suspend/unsuspend (immediate socket disconnect + `403 ACCOUNT_SUSPENDED`), report queue with atomic resolve, showcase hide/restore/feature, admin project delete, append-only `AuditLog`.

## Tech Stack

- **Client (`client/`):** React 19, Vite, Tailwind CSS v4 (Midnight Velvet `@theme`), React Router v7, Axios, React Hot Toast, Lucide React, `@dnd-kit`, `socket.io-client`, `recharts` (lazy admin chunk), Vitest + Testing Library.
- **Server (`server/`):** Node.js 24 (ES modules), Express 5, Mongoose 9, MongoDB, Socket.IO, `bcryptjs`, `jsonwebtoken`, `helmet`, `cors`, `express-rate-limit`, Multer, Cloudinary, `node:test`, `mongodb-memory-server`.

## Architecture

```mermaid
flowchart LR
  Browser["React 19 Client (Vite)"] -->|HTTP JSON + Bearer JWT| API["Express 5 API (/api)"]
  Browser <-->|WebSocket + JWT| IO["Socket.IO Server"]
  API --> DB[("MongoDB")]
  IO --> DB
  API -->|Upload/Destroy| Cloud["Cloudinary"]
  API -->|Read-only + ETag| GH["GitHub REST API"]
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/SECURITY.md](docs/SECURITY.md), [docs/API.md](docs/API.md), [docs/TESTING.md](docs/TESTING.md), and [docs/REVIEW.md](docs/REVIEW.md) for details.

## Run Locally

### Prerequisites
- Node.js `>=24` (see `.nvmrc`)
- MongoDB Atlas connection string (or local MongoDB)
- Optional: Cloudinary account (all 3 vars required together if enabled)
- Optional: GitHub token (higher read-only API rate limit)

### 1. Backend (`server/`)
```powershell
cd server
npm install
npm install -D mongodb-memory-server
copy .env.example .env
# Generate a JWT_SECRET and place it in server/.env:
npm run gen-secret
npm run dev
```

### 2. Frontend (`client/`)
```powershell
cd client
npm install
npm install -D vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event eslint-plugin-jsx-a11y
copy .env.example .env
npm run dev
```
Open `http://localhost:5173`.

### 3. Local Demo Data (optional)
```powershell
cd server
npm run seed:demo -- --yes
# Reset only @demo.forgehub.local data:
npm run seed:demo -- --yes --reset
```
- **Demo user:** `demo1@demo.forgehub.local` / `DemoPassword123!`
- **Demo admin:** `admin@demo.forgehub.local` / `DemoPassword123!`
- Note: demo showcases are seeded directly **without screenshots**.

## Scripts Reference

| Folder | Script | Purpose |
|---|---|---|
| `server/` | `npm start` | Start server (`node server.js`) |
| `server/` | `npm run dev` | Start server with `nodemon` |
| `server/` | `npm test` | Run all unit + integration tests (`node --test`) |
| `server/` | `npm run test:unit` | Run unit tests only |
| `server/` | `npm run test:integration` | Run `MongoMemoryServer` integration tests |
| `server/` | `npm run gen-secret` | Print a 48-byte `base64url` secret for `JWT_SECRET` |
| `server/` | `npm run seed:demo -- --yes` | Seed local demo users, projects, tasks, and admin |
| `server/` | `npm run make-admin -- <email>` | Promote (or `--revoke`) an admin via CLI |
| `server/` | `npm run repair:showcase-counts` | Recompute `likeCount` from `Like` documents |
| `server/` | `npm run test:sockets` / `test:github` / `test:notifications` / `test:showcase` / `test:admin` | Live smoke tests against `http://localhost:5000` |
| `client/` | `npm run dev` / `build` / `lint` / `test` / `test:watch` | Dev server, production bundle, ESLint (+ `jsx-a11y`), Vitest |

## Testing

```powershell
# Backend (isolated — does not read server/.env or touch Atlas)
cd server
npm test
node --test --experimental-test-coverage

# Frontend
cd client
npm run lint
npm test
npm run build
```

*(Exact test counts and coverage numbers are not hardcoded here — run the commands above locally to see current output.)*

## Security Highlights
- `role` and `status` read from MongoDB on every protected request (never trusted from JWT claims).
- Strict allow-list input validators and strict public/admin output mappers.
- Atomic conditional MongoDB updates for team slots, report resolution, showcase hiding, and screenshot caps.
- Magic-byte file signature checks for avatars and screenshots.
- Append-only `AuditLog` and CLI-only admin promotion (`scripts/makeAdmin.js`).
- Startup `validateEnv` checks (variable names only; secrets never logged) and query-string redaction in request logs.

## Known Limitations
- JWT is stored in `localStorage` (accessible to JS if an XSS ever existed).
- Rate-limit buckets and Socket.IO presence live in Node memory (single server instance only).
- No email verification, password reset, or 2FA yet.
- No server-side JWT revocation list beyond account suspension or token expiry.
- GitHub username linking checks existence only (not OAuth ownership).
- Runs locally only; not yet deployed.

## Author

Sahil Maity — [GitHub](https://github.com/sahilmaity72)
