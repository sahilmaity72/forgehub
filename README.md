# ForgeHub

**Developer Team Formation & Project Collaboration Platform**

Developers often have project ideas but struggle to find teammates with complementary skills. ForgeHub helps developers **discover projects, match with compatible teams, manage join requests, build together, and track tasks on a Kanban board** in one place.

> **Status:** Active local development — **Phases 1–7 are implemented**. **Phases 8–12 are planned**. ForgeHub is not deployed yet.

## Screenshots

Screenshots are not committed yet. Capture and place them in `docs/` before publishing:

- `docs/home.png` — Landing page (Midnight Velvet theme)
- `docs/login.png` — Login / Register cards
- `docs/dashboard.png` — Authenticated dashboard (completeness ring, recommendations, My tasks)
- `docs/projects.png` — Project discovery feed with filters and match badges
- `docs/workspace.png` — Team workspace Kanban board

## Progress Checklist

**Legend:** `Implemented` = code written · `Tested` = covered by automated `node:test` unit/controller tests (46 prior tests ran and passed; Stage A added 3 new test suites to re-run locally) · `Planned` = not started

- [x] **Phase 1 — Foundation** (`Implemented`)
  - React 19 + Vite + Tailwind CSS v4 frontend, Express 5 + Mongoose backend, MongoDB Atlas connection
- [x] **Phase 2 — Authentication** (`Implemented` · `Stage A tests added`)
  - Register, login, JWT (7-day expiry), bcryptjs hashing, `protect` middleware, protected & public-only routes, session restore
- [x] **Phase 3 — Developer Profiles** (`Implemented` · `Stage A tests added`)
  - Editable profile, allow-list mass-assignment protection, skills/interests tags, Cloudinary avatar upload with magic-byte signature validation, public developer profiles, profile completeness ring
- [x] **Phase 4 — Projects** (`Implemented` · `Stage A tests added`)
  - Full project CRUD, search/filter/sort/pagination, owner-only editing/deletion, atomic `maxTeamSize` guard, demo project seed script
- [x] **Phase 5 — Smart Matching** (`Implemented` · `Tested`)
  - Pure rule-based scoring engine (0–100), breakdown bars, compatibility badge, `sort=match`, recommended projects endpoint
- [x] **Phase 6 — Collaboration & Teams** (`Implemented` · `Tested`)
  - Join requests with partial unique pending index, 3-request cap, atomic slot claim + compensation rollback, team roles & member management, workspace shell, paginated request endpoints
- [x] **Phase 7 — Task Management & Kanban** (`Implemented` · `Tested`)
  - Kanban board (`To Do`, `In Progress`, `Completed`) with `@dnd-kit`, keyboard & `"Move to"` accessibility fallback, UTC date-only due dates, position-gap ordering + automatic rebalance, optimistic concurrency guard, overview stats, Dashboard `"My tasks"`
- [ ] **Phase 8 — Real-Time Team Chat (Socket.IO)** (`Planned`)
- [ ] **Phase 9 — GitHub Integration** (`Planned`)
- [ ] **Phase 10 — Notifications** (`Planned`)
- [ ] **Phase 11 — Project Showcase (likes & bookmarks)** (`Planned`)
- [ ] **Phase 12 — Admin Dashboard & Deployment** (`Planned`)

## Tech Stack

### Frontend (`client/`)
- **Core:** React 19, Vite, React Router v7
- **Styling:** Tailwind CSS v4 (`@theme` Midnight Velvet design system — `DM Sans`, `Instrument Serif`, `JetBrains Mono`)
- **Networking & UX:** Axios (normalized errors + JWT interceptor), React Hot Toast, Lucide React
- **Drag & Drop:** `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`

### Backend (`server/`)
- **Core:** Node.js (ES modules), Express 5, Mongoose 9
- **Database:** MongoDB Atlas
- **Auth & Security:** JWT (`jsonwebtoken`), `bcryptjs`, `cors` (allow-list via `CLIENT_URL`), `helmet`, `express-rate-limit` *(install required — see setup below)*
- **Uploads:** Multer (memory storage + magic-byte validation), Cloudinary
- **Testing:** Node built-in test runner (`node:test` + `node:assert/strict`)

## Smart Matching Algorithm

Implemented as pure functions in `server/services/matchingService.js`. Scores are **never stored in MongoDB** — they are calculated on read so profile or project edits are reflected immediately.

| Factor | Weight | Rule |
|---|---:|---|
| **Skills** | 50% | Normalized `\|userSkills ∩ requiredSkills\| / \|requiredSkills\|` (neutral `0.5` if project lists no required skills; `0` if user has no skills) |
| **Interests** | 20% | Matches between `user.interests` and `[project.category, ...project.technologies]`, saturated at 2 matches (`min(1, matches / 2)`) |
| **Experience** | 15% | `gap = userLevel - projectDifficulty` (`0 → 1.0`, `+1 → 0.75`, `+2 → 0.5`, `-1 → 0.5`, `-2 → 0`) |
| **Availability** | 15% | `available → 1.0`, `limited → 0.5`, `unavailable → 0` |

Total score = `Math.round(50 * skills + 20 * interests + 15 * experience + 15 * availability)` (`0–100`). Returns `null` for the project owner and existing members.

## Database Architecture

### `User`
- Auth & account: `name`, `email` (unique), `password` (`select: false`), `role` (`user | admin`)
- Profile: `bio`, `avatar`, `skills[]`, `interests[]` (lowercased), `experienceLevel`, `availability`, `githubUsername`, `previousProjects[]`
- Indexes: unique index on `email`

### `Project`
- Details: `name`, `description`, `category`, `requiredSkills[]`, `technologies[]`, `difficulty`, `maxTeamSize` (2–20), `status` (`recruiting | in-progress | completed`), `githubRepo`, `liveLink`
- Team: `owner`, `members[]`, `memberRoles[]` (`{ user, role, joinedAt }`, kept in sync exclusively via `services/teamService.js`), virtual `memberCount`
- Indexes: text index (`name`, `description`), `{ status: 1, createdAt: -1 }`, `{ category: 1 }`, `{ difficulty: 1 }`, `{ owner: 1 }`, `{ members: 1 }`, `{ requiredSkills: 1 }`, `{ technologies: 1 }`

### `CollaborationRequest`
- Fields: `project`, `applicant`, `message`, `preferredRole`, `status` (`pending | accepted | rejected | withdrawn`), `decidedAt`, `decisionNote`
- Indexes: unique partial `{ project: 1, applicant: 1 }` where `status: "pending"`, `{ project: 1, status: 1, createdAt: -1 }`, `{ project: 1, applicant: 1, createdAt: -1 }`, `{ applicant: 1, createdAt: -1 }`

### `Task`
- Fields: `project`, `title`, `description`, `status` (`todo | in-progress | completed`), `priority` (`low | medium | high`), `assignee`, `createdBy`, `dueDate` (UTC midnight), `position` (`POSITION_GAP = 1000`), `completedAt`, virtual `isOverdue`
- Indexes: `{ project: 1, status: 1, position: 1 }`, `{ project: 1, assignee: 1 }`, `{ assignee: 1, status: 1, dueDate: 1 }`

## API Endpoints

All endpoints return JSON errors shaped as `{ "message": "..." }`. Authenticated routes require `Authorization: Bearer <token>`.

### Health & Auth
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| GET | `/api/health` | No | Server health check |
| POST | `/api/auth/register` | No | Rate-limited (20 / 15 min); returns `{ _id, name, email, token }` |
| POST | `/api/auth/login` | No | Rate-limited (20 / 15 min); returns `{ _id, name, email, token }` |
| GET | `/api/auth/me` | Yes | Current user session data |

### Profiles (`/api/users`)
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| GET | `/api/users/me` | Yes | Full profile of current user |
| PATCH | `/api/users/me` | Yes | Allow-listed partial update (blocks `role`, `email`, `password`, `avatar`, `_id`) |
| POST | `/api/users/me/avatar` | Yes | `multipart/form-data` field `avatar`; JPG/PNG/WebP, max 2 MB, magic-byte checked |
| DELETE | `/api/users/me/avatar` | Yes | Removes Cloudinary avatar |
| GET | `/api/users/:id` | Yes | Public profile only (never exposes `email`, `role`, or `password`) |

### Projects & Matching (`/api/projects`)
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| GET | `/api/projects/mine` | Yes | Projects where user is owner or member |
| GET | `/api/projects/recommended` | Yes | Top open matches (`?limit=6`, max `20`) |
| GET | `/api/projects` | Yes | Filters: `search`, `category`, `status`, `difficulty`, `skills`, `tech`, `teamSize=open`, `minSize`, `maxSize`, `sort` (`newest \| oldest \| popular \| match`), `page` (default `1`), `limit` (default `12`, max `50`) |
| POST | `/api/projects` | Yes | Create project (`owner`/`members` always set from JWT) |
| GET | `/api/projects/:id` | Yes | Full detail + `compatibility` breakdown + `viewer` state |
| PATCH | `/api/projects/:id` | Owner | Partial update with atomic `maxTeamSize` guard |
| DELETE | `/api/projects/:id` | Owner | Atomic owner-scoped delete; removes child requests & tasks |

### Collaboration & Teams (`/api/requests`, `/api/projects/:id/...`)
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| POST | `/api/projects/:id/requests` | Yes | Create join request (max 1 pending, max 3 total per project) |
| GET | `/api/projects/:id/requests` | Owner | Paginated (`?status=`, `page=1`, `limit=12`, max `50`) with compatibility |
| GET | `/api/requests/mine` | Yes | Paginated (`?status=`, `page=1`, `limit=12`, max `50`) returning `{ requests, page, limit, total, totalPages }` |
| GET | `/api/requests/pending-count` | Yes | Pending count across owned projects |
| PATCH | `/api/requests/:id/withdraw` | Applicant | Pending requests only |
| PATCH | `/api/requests/:id/accept` | Owner | Atomic transition + `claimSlot` with rollback compensation |
| PATCH | `/api/requests/:id/reject` | Owner | Optional `note` (max 300 chars) |
| GET | `/api/projects/:id/team` | Member | Team roster with roles |
| PATCH | `/api/projects/:id/team/:userId/role` | Owner / Self | Update role |
| DELETE | `/api/projects/:id/team/:userId` | Owner / Self | Remove or leave (owners cannot leave); unassigns member's tasks |

### Tasks (`/api/tasks`, `/api/projects/:id/tasks`)
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| GET | `/api/tasks/mine` | Yes | Up to 50 incomplete assigned tasks sorted by due date & priority |
| GET | `/api/projects/:id/tasks/stats` | Member | Aggregation: `{ todo, inProgress, completed, total, overdue, byAssignee }` |
| GET | `/api/projects/:id/tasks` | Member | Filters: `assignee` (`me` or ID), `priority`, `overdue=true` |
| POST | `/api/projects/:id/tasks` | Member | Max 300 tasks/project; assignee must be current member |
| PATCH | `/api/projects/:id/tasks/:taskId` | Member | Partial update scoped by `_id` + `project` (IDOR-safe) |
| PATCH | `/api/projects/:id/tasks/:taskId/move` | Member | Position-gap move with auto-rebalance and `409` concurrency guard |
| DELETE | `/api/projects/:id/tasks/:taskId` | Owner / Creator | Permanently deletes task |

## Project Structure

```text
forgehub/
├── client/                  # React 19 + Vite + Tailwind CSS v4
│   ├── src/
│   │   ├── components/      # ErrorBoundary, Navbar, ProtectedRoute, home/, profile/, projects/, matching/, collaboration/, tasks/
│   │   ├── context/         # AuthContext
│   │   ├── pages/           # Home, Login, Register, Dashboard, Profile, EditProfile, DeveloperProfile, Projects, CreateProject, EditProject, ProjectDetail, MyProjects, ProjectRequests, MyRequests, ProjectWorkspace
│   │   ├── services/        # api.js, authService, userService, projectService, requestService, teamService, taskService
│   │   ├── utils/           # profileUtils, projectUtils, teamUtils, taskUtils
│   │   ├── App.jsx
│   │   ├── index.css        # Midnight Velvet @theme tokens
│   │   └── main.jsx
│   └── .env.example
├── server/                  # Node.js + Express 5 + Mongoose
│   ├── config/              # cloudinary.js
│   ├── controllers/         # auth, user, project, request, team, task
│   ├── middleware/          # authMiddleware, errorMiddleware, projectAccess, uploadMiddleware
│   ├── models/              # User, Project, CollaborationRequest, Task
│   ├── routes/              # authRoutes, userRoutes, projectRoutes, requestRoutes, taskRoutes
│   ├── services/            # matchingService, teamService, taskService
│   ├── test/                # node:test suites (matching, validators, taskPosition, fileSignature, errorHandler, isolated controller tests)
│   ├── utils/               # constants, pagination, fileSignature, validators, projectValidators, projectQueryBuilder, requestValidators, taskValidators, taskPosition, matchingHelpers, seedProjects, backfillMemberRoles
│   ├── app.js               # Express app factory (security, CORS, rate limit, routes, error handler)
│   ├── server.js            # Entry point (DB connection + graceful shutdown)
│   └── .env.example
└── README.md
```

## Installation & Setup

### Prerequisites
- Node.js (LTS)
- MongoDB Atlas cluster
- Cloudinary account (for avatar uploads)

### 1. Clone
```powershell
git clone https://github.com/sahilmaity72/forgehub.git
cd forgehub
```

### 2. Backend (`server/`)
```powershell
cd server
npm install
# If upgrading from an earlier commit without security packages:
npm install helmet express-rate-limit
copy .env.example .env
# Fill in server/.env values, then run:
npm run dev
```

Optional maintenance scripts (refuse to run when `NODE_ENV=production`):
```powershell
npm run seed:projects       # Seeds 12 demo projects for the first existing user
npm run migrate:team-roles  # Backfills memberRoles for older projects
```

### 3. Frontend (`client/`)
```powershell
cd client
npm install
copy .env.example .env
npm run dev
```
Open `http://localhost:5173`.

## Environment Variables

Never commit `.env` files. Only `.env.example` templates are tracked.

### `server/.env`
| Variable | Purpose | Example |
|---|---|---|
| `NODE_ENV` | Runtime mode (`development`, `production`, `test`) | `development` |
| `PORT` | Backend server port | `5000` |
| `CLIENT_URL` | Allowed CORS origin(s), comma-separated | `http://localhost:5173` |
| `MONGO_URI` | MongoDB connection string | `mongodb+srv://...` |
| `JWT_SECRET` | Long random secret for signing JWTs | *(generate securely)* |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name | *(from dashboard)* |
| `CLOUDINARY_API_KEY` | Cloudinary API key | *(from dashboard)* |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret | *(from dashboard)* |

### `client/.env`
| Variable | Purpose | Example |
|---|---|---|
| `VITE_API_URL` | Backend API base URL | `http://localhost:5000/api` |

## Testing & Verification

### Backend Tests (isolated — does not connect to production MongoDB)
```powershell
cd server
npm test
```

### Frontend Lint & Build
```powershell
cd client
npm run lint
npm run build
```

## Author

Sahil Maity — [GitHub](https://github.com/sahilmaity72)
