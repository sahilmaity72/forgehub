import "dotenv/config";
import http from "node:http";
import mongoose from "mongoose";
import { validateEnv } from "./config/envSchema.js";
import app from "./app.js";
import { initSocket } from "./sockets/index.js";
import { logGithubTokenStatus } from "./services/githubService.js";
import { startDeadlineJob } from "./jobs/deadlineJob.js";

const isProd = process.env.NODE_ENV === "production";
const envReport = validateEnv(process.env, { production: isProd });
if (envReport.errors.length > 0) {
  for (const err of envReport.errors) console.error(`ENV ERROR: ${err}`);
  process.exit(1);
}
if (envReport.warnings.length > 0) {
  for (const warn of envReport.warnings) console.warn(`ENV WARN: ${warn}`);
}

const PORT = process.env.PORT || 5000;

// Socket.IO needs the raw Node HTTP server so it can intercept HTTP `Upgrade`
// handshakes on the same port as Express (an Express `app` is just a request
// handler function, not a TCP/HTTP server).
const server = http.createServer(app);
initSocket(server);

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");
    // Only start accepting HTTP + WebSocket traffic after MongoDB is ready.
    server.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
      logGithubTokenStatus();
      startDeadlineJob();
    });
  })
  .catch((err) => {
    console.error("MongoDB connection failed:", err.message);
    process.exit(1);
  });

function shutdown(signal) {
  console.log(`${signal} received, shutting down gracefully`);
  server.close(() => {
    mongoose.disconnect().finally(() => process.exit(0));
  });
}

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled promise rejection:", reason?.message || reason);
});

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
