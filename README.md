# ForgeHub

**Developer Team Formation & Project Collaboration Platform**

Developers often have project ideas but struggle to find teammates with complementary skills. ForgeHub helps them **discover, match, form teams, build, manage, and showcase** projects in one place.

> Status: under active development, built phase by phase.

## Screenshots

| Home | Login | Dashboard |
|------|-------|-----------|
| ![Home](docs/home.png) | ![Login](docs/login.png) | ![Dashboard](docs/dashboard.png) |

## Tech Stack

**Frontend:** React, Vite, Tailwind CSS, React Router, Axios
**Backend:** Node.js, Express, Mongoose
**Database:** MongoDB Atlas
**Auth:** JWT, bcrypt
**Planned:** Socket.IO, GitHub API, Cloudinary

## Progress

- [x] Project setup, Express server, MongoDB Atlas connection
- [x] Authentication: register, login, JWT, auth middleware, protected routes
- [ ] Developer profiles (skills, interests, experience, GitHub username)
- [ ] Project creation, discovery, search and filters
- [ ] Smart team matching (compatibility score)
- [ ] Join requests, teams and roles
- [ ] Kanban task management
- [ ] Real-time team chat (Socket.IO)
- [ ] GitHub integration
- [ ] Notifications
- [ ] Project showcase (likes and bookmarks)
- [ ] Admin dashboard
- [ ] Testing and deployment

## Planned Matching Algorithm

Compatibility between a developer and a project is rule-based:

| Factor | Weight |
|--------|--------|
| Skill match | 50% |
| Interest match | 20% |
| Experience | 15% |
| Availability | 15% |

## Getting Started

### Prerequisites
- Node.js (LTS)
- A MongoDB Atlas cluster

### 1. Clone
```bash
git clone https://github.com/sahilmaity72/forgehub.git
cd forgehub
```

### 2. Server
```bash
cd server
npm install
```
Create `server/.env`:
```
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
```
Run it:
```bash
npm run dev
```

### 3. Client
```bash
cd client
npm install
npm run dev
```
Open http://localhost:5173

## API (so far)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/register` | Create an account | No |
| POST | `/api/auth/login` | Log in, receive a JWT | No |
| GET | `/api/auth/me` | Get the current user | Yes |

## Author

Sahil Maity, [GitHub](https://github.com/sahilmaity72)