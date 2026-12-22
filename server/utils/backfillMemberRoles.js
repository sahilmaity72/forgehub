import "dotenv/config";
import mongoose from "mongoose";
import Project from "../models/Project.js";

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to run backfillMemberRoles in production.");
  process.exit(1);
}

async function backfill() {
  await mongoose.connect(process.env.MONGO_URI);

  const projects = await Project.find({});
  let updatedCount = 0;

  for (const project of projects) {
    const existingIds = new Set(
      (project.memberRoles || []).map((entry) => String(entry.user))
    );
    let changed = false;

    for (const memberId of project.members || []) {
      const idStr = String(memberId);
      if (!existingIds.has(idStr)) {
        project.memberRoles.push({
          user: memberId,
          role: "other",
          joinedAt: project.createdAt || new Date(),
        });
        existingIds.add(idStr);
        changed = true;
      }
    }

    if (changed) {
      await project.save();
      updatedCount += 1;
    }
  }

  console.log(`Backfill complete: updated ${updatedCount} project(s).`);
  await mongoose.disconnect();
}

backfill().catch(async (error) => {
  console.error("Backfill failed:", error.message);
  await mongoose.disconnect();
  process.exit(1);
});
