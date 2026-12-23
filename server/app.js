import express from "express";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";
import { rateLimit } from "express-rate-limit";
import { requestLogger } from "./middleware/requestLogger.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import projectRoutes from "./routes/projectRoutes.js";
import requestRoutes from "./routes/requestRoutes.js";
import taskRoutes from "./routes/taskRoutes.js";
import githubRoutes from "./routes/githubRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import showcaseRoutes from "./routes/showcaseRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import { errorHandler, notFound } from "./middleware/errorMiddleware.js";

function parseAllowedOrigins() {
  const configured = (process.env.CLIENT_URL || "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  if (configured.length > 0) return configured;

  // Keep local Vite development working when CLIENT_URL is not set yet.
  if (process.env.NODE_ENV !== "production") {
    return ["http://localhost:5173", "http://127.0.0.1:5173"];
  }

  return [];
}

const LOCAL_DEV_ORIGIN_REGEX = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/;

function createCorsOptions() {
  const allowedOrigins = parseAllowedOrigins();
  const isProd = process.env.NODE_ENV === "production";

  return {
    origin(origin, callback) {
      // Allow non-browser requests (Postman, curl, server-to-server) with no Origin header.
      if (!origin) return callback(null, true);

      const normalized = origin.replace(/\/+$/, "");
      if (
        allowedOrigins.includes(normalized) ||
        (!isProd && LOCAL_DEV_ORIGIN_REGEX.test(normalized))
      ) {
        return callback(null, true);
      }

      const corsError = new Error("Not allowed by CORS");
      corsError.statusCode = 403;
      return callback(corsError);
    },
    credentials: true,
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  };
}

export function createApp(options = {}) {
  const enableRateLimit =
    options.enableRateLimit ?? process.env.NODE_ENV !== "test";

  const app = express();

  // Trust proxy hop count so req.ip reflects real visitor IP behind a reverse proxy.
  // Wrong setting: `false` behind a proxy lumps everyone into one IP rate-limit bucket;
  // `true` blindly lets attackers spoof X-Forwarded-For to bypass limits.
  app.set("trust proxy", Number(process.env.TRUST_PROXY) || false);

  // Security headers (CSP disabled for pure JSON API responses).
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: "cross-origin" },
    })
  );

  app.use(cors(createCorsOptions()));
  app.use(express.json({ limit: "100kb" }));

  // Liveness vs readiness (exempt from rate limits and request logging):
  // - /api/health (liveness): is the Node process alive and answering HTTP?
  // - /api/health/ready (readiness): can this instance safely serve traffic
  //   (MongoDB connected AND answers a ping within 2 seconds)?
  app.get("/api/health", (_req, res) => {
    res.status(200).json({
      status: "ok",
      uptimeSec: Math.floor(process.uptime()),
    });
  });

  app.get("/api/health/ready", async (_req, res) => {
    if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
      return res.status(503).json({ status: "not-ready" });
    }
    let timer;
    try {
      await Promise.race([
        mongoose.connection.db.admin().ping(),
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error("ping timeout")), 2000);
        }),
      ]);
      return res.status(200).json({ status: "ready" });
    } catch {
      return res.status(503).json({ status: "not-ready" });
    } finally {
      clearTimeout(timer);
    }
  });

  app.use(requestLogger);

  if (enableRateLimit) {
    const apiLimiter = rateLimit({
      windowMs: 15 * 60 * 1000, // 15 minutes
      limit: 300,
      standardHeaders: true,
      legacyHeaders: false,
      message: { message: "Too many requests, please try again later" },
    });

    const authLimiter = rateLimit({
      windowMs: 15 * 60 * 1000, // 15 minutes
      limit: 20,
      standardHeaders: true,
      legacyHeaders: false,
      message: {
        message: "Too many authentication attempts, please try again later",
      },
    });

    app.use("/api", apiLimiter);
    // Strict limiter applies only to login & register, NOT /api/auth/me.
    app.use("/api/auth/login", authLimiter);
    app.use("/api/auth/register", authLimiter);
  }

  app.get("/", (req, res) => {
    res.send("Hello ForgeHub");
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/users", userRoutes);
  app.use("/api/projects", projectRoutes);
  app.use("/api/requests", requestRoutes);
  app.use("/api/tasks", taskRoutes);
  app.use("/api/github", githubRoutes);
  app.use("/api/notifications", notificationRoutes);
  app.use("/api/showcase", showcaseRoutes);
  app.use("/api/reports", reportRoutes);
  app.use("/api/admin", adminRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

const app = createApp();
export default app;
