import http from "node:http";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

// Configure isolated test env BEFORE dynamically importing app or models.
// Never reads server/.env, never calls Cloudinary/GitHub, never starts sockets/jobs.
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "integration-test-only-secret-key-at-least-32-chars";

let MongoMemoryServer;
try {
  ({ MongoMemoryServer } = await import("mongodb-memory-server"));
} catch {
  throw new Error(
    "mongodb-memory-server is not installed. Run `npm install -D mongodb-memory-server` in server/."
  );
}

const { createApp } = await import("../../../app.js");
const { default: User } = await import("../../../models/User.js");
const { default: Project } = await import("../../../models/Project.js");
const { default: CollaborationRequest } = await import("../../../models/CollaborationRequest.js");
const { default: Task } = await import("../../../models/Task.js");
const { default: Message } = await import("../../../models/Message.js");
const { default: Notification } = await import("../../../models/Notification.js");
const { default: Showcase } = await import("../../../models/Showcase.js");
const { default: Like } = await import("../../../models/Like.js");
const { default: Bookmark } = await import("../../../models/Bookmark.js");
const { default: Report } = await import("../../../models/Report.js");
const { default: AuditLog } = await import("../../../models/AuditLog.js");
const { default: GithubCache } = await import("../../../models/GithubCache.js");

const MODELS = [
  User,
  Project,
  CollaborationRequest,
  Task,
  Message,
  Notification,
  Showcase,
  Like,
  Bookmark,
  Report,
  AuditLog,
  GithubCache,
];

export const TEST_PASSWORD = "Password123!";
const TEST_HASH = await bcrypt.hash(TEST_PASSWORD, 4);

export async function startTestServer({ enableRateLimit = false } = {}) {
  let mongod;
  try {
    mongod = await MongoMemoryServer.create();
  } catch (err) {
    throw new Error(
      `Could not start MongoMemoryServer (binary download/cache issue): ${err?.message || err}`
    );
  }

  await mongoose.connect(mongod.getUri());
  // Ensure every unique and partial index exists before tests run.
  await Promise.all(MODELS.map((m) => m.init()));

  const app = createApp({ enableRateLimit });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  async function resetDb() {
    const collections = await mongoose.connection.db.collections();
    await Promise.all(collections.map((c) => c.deleteMany({})));
  }

  async function makeUser(overrides = {}) {
    const suffix = Math.random().toString(36).slice(2, 8);
    return User.create({
      name: overrides.name || `User ${suffix}`,
      email: (overrides.email || `user-${suffix}@test.local`).toLowerCase(),
      password: overrides.password ? await bcrypt.hash(overrides.password, 4) : TEST_HASH,
      role: overrides.role || "user",
      status: overrides.status || "active",
      suspendedReason: overrides.suspendedReason || "",
      skills: overrides.skills || ["react", "node"],
      interests: overrides.interests || ["web"],
      experienceLevel: overrides.experienceLevel || "intermediate",
      availability: overrides.availability || "available",
      notificationPrefs: overrides.notificationPrefs,
    });
  }

  function tokenFor(userOrId) {
    const id = userOrId?._id ? userOrId._id : userOrId;
    return jwt.sign({ id: String(id) }, process.env.JWT_SECRET, { expiresIn: "1h" });
  }

  function api(token) {
    async function request(method, path, payload) {
      const headers = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const opts = { method, headers };
      if (payload !== undefined) {
        headers["Content-Type"] = "application/json";
        opts.body = typeof payload === "string" ? payload : JSON.stringify(payload);
      }
      const res = await fetch(`${baseUrl}${path}`, opts);
      const body = await res.json().catch(() => ({}));
      return { status: res.status, body, headers: res.headers };
    }
    return {
      request,
      get: (p) => request("GET", p),
      post: (p, b) => request("POST", p, b),
      put: (p, b) => request("PUT", p, b),
      patch: (p, b) => request("PATCH", p, b),
      delete: (p, b) => request("DELETE", p, b),
    };
  }

  async function stop() {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    await mongod.stop();
  }

  return {
    baseUrl,
    stop,
    resetDb,
    makeUser,
    tokenFor,
    api,
    models: {
      User, Project, CollaborationRequest, Task, Message,
      Notification, Showcase, Like, Bookmark, Report, AuditLog,
    },
  };
}
