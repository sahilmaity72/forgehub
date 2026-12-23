import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import User from "../models/User.js";
import Project from "../models/Project.js";
import CollaborationRequest from "../models/CollaborationRequest.js";
import Task from "../models/Task.js";
import Message from "../models/Message.js";
import Notification from "../models/Notification.js";
import Showcase from "../models/Showcase.js";
import Like from "../models/Like.js";
import Bookmark from "../models/Bookmark.js";
import { deleteProjectCascade } from "../services/projectCascade.js";

const DEMO_DOMAIN = "@demo.forgehub.local";
const DEMO_PASSWORD = "DemoPassword123!";
const ADMIN_EMAIL = `admin${DEMO_DOMAIN}`;

const DEMO_USERS = [
  { name: "Asha Rao", skills: ["react", "tailwind", "typescript"], interests: ["web", "ui-ux"], level: "intermediate", avail: "available" },
  { name: "Rohan Das", skills: ["node", "express", "mongodb"], interests: ["web", "devtools"], level: "advanced", avail: "available" },
  { name: "Maya Patel", skills: ["python", "pytorch", "fastapi"], interests: ["ai-ml", "data"], level: "advanced", avail: "limited" },
  { name: "Kabir Sen", skills: ["react-native", "expo", "firebase"], interests: ["mobile", "web"], level: "intermediate", avail: "available" },
  { name: "Neha Kulkarni", skills: ["sql", "python", "pandas"], interests: ["data", "ai-ml"], level: "beginner", avail: "available" },
  { name: "Dev Sharma", skills: ["unity", "csharp", "blender"], interests: ["game"], level: "intermediate", avail: "limited" },
  { name: "Tara Nair", skills: ["docker", "linux", "github-actions"], interests: ["devtools", "iot"], level: "advanced", avail: "available" },
  { name: "Arjun Verma", skills: ["arduino", "mqtt", "node"], interests: ["iot", "devtools"], level: "beginner", avail: "available" },
  { name: "Isha Mehta", skills: ["figma", "css", "react"], interests: ["web", "mobile"], level: "intermediate", avail: "available" },
  { name: "Vikram Joshi", skills: ["node", "postgres", "redis"], interests: ["devtools", "data"], level: "advanced", avail: "unavailable" },
];

const CATEGORIES = ["web", "mobile", "ai-ml", "game", "data", "devtools", "iot", "other"];
const DIFFS = ["beginner", "intermediate", "advanced"];
const STATUSES = ["recruiting", "in-progress", "completed"];

async function resetDemoData() {
  const demoUsers = await User.find({ email: new RegExp(`${DEMO_DOMAIN.replace(".", "\\.")}$`, "i") }).select("_id").lean();
  const userIds = demoUsers.map((u) => u._id);
  if (userIds.length === 0) return;

  const projects = await Project.find({ owner: { $in: userIds } }).select("_id").lean();
  for (const proj of projects) {
    await deleteProjectCascade(proj);
    await Project.deleteOne({ _id: proj._id });
  }
  await Promise.all([
    CollaborationRequest.deleteMany({ applicant: { $in: userIds } }),
    Like.deleteMany({ user: { $in: userIds } }),
    Bookmark.deleteMany({ user: { $in: userIds } }),
    Notification.deleteMany({ recipient: { $in: userIds } }),
    Message.deleteMany({ sender: { $in: userIds } }),
    User.deleteMany({ _id: { $in: userIds } }),
  ]);
}

async function run() {
  if (process.env.NODE_ENV === "production") {
    console.error("Refusing to run seed:demo in production.");
    process.exit(1);
  }
  if (!process.argv.includes("--yes")) {
    console.error("Pass --yes to confirm local demo seeding (add --reset to replace demo data).");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  try {
    if (process.argv.includes("--reset")) await resetDemoData();
    const hash = await bcrypt.hash(DEMO_PASSWORD, 10);

    const users = [];
    for (let i = 0; i < DEMO_USERS.length; i += 1) {
      const spec = DEMO_USERS[i];
      const email = `demo${i + 1}${DEMO_DOMAIN}`;
      const doc = await User.findOneAndUpdate(
        { email },
        {
          $setOnInsert: {
            name: spec.name, email, password: hash, role: "user", status: "active",
            bio: `Demo developer focused on ${spec.skills[0]} and collaborative builds.`,
            skills: spec.skills, interests: spec.interests,
            experienceLevel: spec.level, availability: spec.avail,
          },
        },
        { upsert: true, returnDocument: "after" }
      );
      users.push(doc);
    }

    await User.findOneAndUpdate(
      { email: ADMIN_EMAIL },
      { $setOnInsert: { name: "Demo Admin", email: ADMIN_EMAIL, password: hash, role: "admin", status: "active" } },
      { upsert: true, returnDocument: "after" }
    );

    const projects = [];
    for (let i = 0; i < 15; i += 1) {
      const owner = users[i % users.length];
      const mate = users[(i + 1) % users.length];
      const name = `Demo Project ${i + 1}`;
      const status = STATUSES[i % STATUSES.length];
      let proj = await Project.findOne({ name, owner: owner._id });
      if (!proj) {
        proj = await Project.create({
          name,
          description: `Local demo build #${i + 1} showcasing ${CATEGORIES[i % CATEGORIES.length]} collaboration inside ForgeHub.`,
          category: CATEGORIES[i % CATEGORIES.length],
          difficulty: DIFFS[i % DIFFS.length],
          status,
          maxTeamSize: 4,
          requiredSkills: owner.skills.slice(0, 2),
          technologies: [...owner.skills.slice(0, 2), "git"],
          owner: owner._id,
          members: [owner._id, mate._id],
          memberRoles: [{ user: owner._id, role: "fullstack" }, { user: mate._id, role: "backend" }],
        });
      }
      projects.push(proj);
    }

    // Seed sample tasks, messages, requests, and published showcases (without screenshots).
    const overdueDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
    for (const proj of projects.slice(0, 5)) {
      if ((await Task.countDocuments({ project: proj._id })) === 0) {
        await Task.insertMany([
          { project: proj._id, title: "Plan MVP scope", status: "completed", priority: "high", assignee: proj.members[0], createdBy: proj.owner, position: 1000, completedAt: new Date() },
          { project: proj._id, title: "Build API endpoints", status: "in-progress", priority: "medium", assignee: proj.members[1], createdBy: proj.owner, position: 1000, dueDate: overdueDate },
          { project: proj._id, title: "Write README notes", status: "todo", priority: "low", assignee: null, createdBy: proj.owner, position: 1000 },
        ]);
      }
      if ((await Message.countDocuments({ project: proj._id })) === 0) {
        await Message.create({ project: proj._id, sender: proj.owner, text: "Welcome to the demo workspace!", clientId: `demo-msg-${proj._id}`.slice(0, 32) });
      }
      if (proj.status === "completed") {
        await Showcase.findOneAndUpdate(
          { project: proj._id },
          {
            $setOnInsert: {
              project: proj._id, owner: proj.owner, slug: `demo-showcase-${String(proj._id).slice(-6)}`,
              title: proj.name, tagline: "Sample completed team build (seeded without screenshots)",
              description: "Seeded directly for local exploration. Upload real screenshots inside Project Detail before demonstrating public galleries.",
              category: proj.category, techStack: proj.technologies, status: "published", publishedAt: new Date(), screenshots: [],
            },
          },
          { upsert: true, returnDocument: "after" }
        );
      }
    }

    const pendingApplicant = users[4];
    const targetRecruiting = projects.find((p) => p.status === "recruiting" && !p.members.some((m) => m.equals(pendingApplicant._id)));
    if (targetRecruiting) {
      await CollaborationRequest.findOneAndUpdate(
        { project: targetRecruiting._id, applicant: pendingApplicant._id, status: "pending" },
        { $setOnInsert: { project: targetRecruiting._id, applicant: pendingApplicant._id, message: "Happy to help with data endpoints!", preferredRole: "backend", status: "pending" } },
        { upsert: true }
      );
    }

    console.log(`Demo seed complete: ${users.length} demo users, 1 demo admin, ${projects.length} projects.`);
    console.log(`Demo user login:  demo1${DEMO_DOMAIN} / ${DEMO_PASSWORD}`);
    console.log(`Demo admin login: ${ADMIN_EMAIL} / ${DEMO_PASSWORD}`);
    console.log("Note: Demo showcases were inserted directly WITHOUT screenshots.");
  } finally {
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error("seedDemo failed:", err?.message || "error");
  process.exit(1);
});
