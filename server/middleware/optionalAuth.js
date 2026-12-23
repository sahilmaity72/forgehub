import jwt from "jsonwebtoken";
import User from "../models/User.js";

// Optional auth middleware: sets req.user when a valid Bearer JWT is present,
// otherwise sets req.user = null and continues (NEVER responds 401).
export function createOptionalAuth({
  verify = (token) => jwt.verify(token, process.env.JWT_SECRET),
  findUser = (id) => User.findById(id),
} = {}) {
  return async function optionalAuth(req, _res, next) {
    req.user = null;
    try {
      const authHeader = req.headers?.authorization;
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return next();
      }
      const token = authHeader.split(" ")[1];
      if (!token) return next();

      const decoded = verify(token);
      if (!decoded?.id) return next();

      const user = await findUser(decoded.id);
      // Treat suspended accounts as guests on public routes.
      if (user && user.status !== "suspended") req.user = user;
    } catch {
      // Invalid/expired token behaves just like a guest visit.
      req.user = null;
    }
    return next();
  };
}

export const optionalAuth = createOptionalAuth();
