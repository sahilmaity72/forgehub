# Testing Guide

## Backend (`server/`)
- **Unit tests** (pure helpers, validators, mappers, services with fakes):
  ```powershell
  cd server
  npm run test:unit
  ```
- **Integration tests** (real Express app via `fetch` + `MongoMemoryServer` with real unique/partial indexes):
  ```powershell
  cd server
  npm install -D mongodb-memory-server   # first time only
  npm run test:integration
  ```
- **All backend tests + coverage:**
  ```powershell
  cd server
  npm test
  node --test --experimental-test-coverage
  ```

Integration tests set their own dummy `JWT_SECRET` and `NODE_ENV=test`, never read `server/.env`, and never connect to Atlas, Cloudinary, or GitHub.

## Live Smoke Tests (optional, against running local server)
- `npm run test:sockets` — Socket.IO auth, rooms, presence, idempotency
- `npm run test:github` — GitHub caching & rate-limit behaviour
- `npm run test:notifications` — live socket alerts, mute prefs, chat unread reset
- `npm run test:showcase` — public privacy, idempotent likes/bookmarks, rate limit
- `npm run test:admin` — RBAC walls, suspension, concurrent resolve, append-only audit

## Frontend (`client/`)
```powershell
cd client
npm install -D vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event eslint-plugin-jsx-a11y   # first time only
npm run lint
npm test
npm run build
```

## CI
`.github/workflows/ci.yml` runs on pushes to `main` and pull requests using `actions/checkout@v4` and `actions/setup-node@v4` with `.nvmrc` (Node 24). It runs server `npm test` + `npm audit --omit=dev --audit-level=high`, and client `npm run lint` + `npm test` + `npm run build` — with zero secrets required.
