import multer from "multer";

// 404 handler for unknown routes, returning ForgeHub's consistent { message } shape.
export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// Centralized Express 5 error handler.
// Express 5 automatically forwards rejected async route promises here.
export function errorHandler(err, req, res, _next) {
  // If headers were already sent, delegate to Express's default handler.
  if (res.headersSent) {
    return _next(err);
  }

  const isProd = process.env.NODE_ENV === "production";

  // Malformed JSON body parsed by express.json()
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ message: "Invalid JSON payload" });
  }

  // Multer upload errors
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ message: "Uploaded file is too large" });
    }
    return res.status(400).json({ message: err.message });
  }

  // Mongoose schema validation error
  if (err?.name === "ValidationError" && err.errors) {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join("; ") || "Validation failed" });
  }

  // Mongoose CastError (e.g. invalid ObjectId that slipped past a route check)
  if (err?.name === "CastError") {
    return res.status(400).json({ message: `Invalid ${err.path || "identifier"}` });
  }

  // MongoDB duplicate key error
  if (err?.code === 11000) {
    const field = err.keyPattern ? Object.keys(err.keyPattern)[0] : "record";
    return res.status(409).json({ message: `Duplicate value for ${field}` });
  }

  // JWT errors
  if (err?.name === "TokenExpiredError") {
    return res.status(401).json({ message: "Not authorized, token expired" });
  }
  if (err?.name === "JsonWebTokenError") {
    return res.status(401).json({ message: "Not authorized, invalid token" });
  }

  // Known HTTP errors (e.g. CORS rejection with statusCode 403)
  const statusCode = err?.statusCode || err?.status || 500;
  if (statusCode >= 400 && statusCode < 500 && err?.message) {
    return res.status(statusCode).json({ message: err.message });
  }

  // Unexpected 5xx errors: log server-side once with requestId; never expose
  // internal messages or stack traces in production responses.
  const requestId = req?.requestId || null;
  console.error(
    `Unhandled error requestId=${requestId || "-"}:`,
    isProd ? err?.message : err?.stack || err?.message
  );
  return res.status(500).json(
    isProd
      ? { message: "Something went wrong", ...(requestId ? { requestId } : {}) }
      : { message: "Server error", ...(requestId ? { requestId } : {}) }
  );
}
