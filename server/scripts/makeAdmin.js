import "dotenv/config";
import mongoose from "mongoose";
import User from "../models/User.js";
import AuditLog from "../models/AuditLog.js";
import { parseMakeAdminArgs } from "./makeAdminArgs.js";

async function run() {
  const parsed = parseMakeAdminArgs(process.argv.slice(2), process.env);
  if (parsed.error) {
    console.error(parsed.error);
    process.exit(1);
  }

  const nextRole = parsed.revoke ? "user" : "admin";
  await mongoose.connect(process.env.MONGO_URI);

  try {
    const existing = await User.findOne({ email: parsed.email }).select("_id email role").lean();
    if (!existing) {
      console.error("No user found with that email");
      process.exitCode = 1;
      return;
    }

    if (parsed.revoke && existing.role === "admin") {
      const adminCount = await User.countDocuments({ role: "admin" });
      if (adminCount <= 1) {
        console.error("Refusing to revoke the last remaining admin");
        process.exitCode = 1;
        return;
      }
    }

    const updated = await User.findOneAndUpdate(
      { _id: existing._id },
      { $set: { role: nextRole } },
      { returnDocument: "after", select: "_id email role" }
    );

    await AuditLog.create({
      actor: null,
      action: "role.change.cli",
      targetType: "user",
      targetId: updated._id,
      summary: `CLI set ${updated.email} role to ${nextRole}`,
      meta: { from: existing.role, to: nextRole },
    });

    console.log(`${updated.email} is now ${nextRole}`);
  } finally {
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error("makeAdmin failed:", err?.message || "error");
  process.exit(1);
});
