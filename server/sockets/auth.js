import jwt from "jsonwebtoken";
import User from "../models/User.js";

// Socket.IO connection middleware: authenticates ONCE during the handshake.
// Never log the raw JWT token.
export async function authenticateSocket(socket, next) {
  try {
    const token = socket.handshake.auth?.token;
    if (typeof token !== "string" || !token.trim()) {
      return next(new Error("Authentication failed"));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id)
      .select("name avatar role status tokenVersion")
      .lean();

    if (!user) {
      return next(new Error("Authentication failed"));
    }

    const tokenTv = typeof decoded.tv === "number" ? decoded.tv : 0;
    const currentTv = typeof user.tokenVersion === "number" ? user.tokenVersion : 0;
    if (tokenTv !== currentTv) {
      return next(new Error("Authentication failed"));
    }

    if (user.status === "suspended") {
      return next(new Error("Account suspended"));
    }

    socket.data.user = {
      id: user._id.toString(),
      name: user.name,
      avatar: user.avatar || "",
    };

    return next();
  } catch {
    return next(new Error("Authentication failed"));
  }
}
