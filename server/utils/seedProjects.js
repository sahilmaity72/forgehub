import "dotenv/config";
import mongoose from "mongoose";
import User from "../models/User.js";
import Project from "../models/Project.js";

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to run seedProjects in production.");
  process.exit(1);
}

const DEMO_PROJECTS = [
  {
    name: "PulseBoard API Monitor",
    description:
      "Lightweight open-source API uptime monitor with webhook alerts, incident timelines, and public status pages for indie developers.",
    category: "web",
    requiredSkills: ["react", "node.js", "mongodb", "ui design"],
    technologies: ["react", "express", "mongodb", "tailwindcss"],
    difficulty: "intermediate",
    maxTeamSize: 5,
    status: "recruiting",
    githubRepo: "https://github.com/forgehub-demo/pulseboard",
    liveLink: "https://pulseboard.example.com",
  },
  {
    name: "CampusLoop Mobile App",
    description:
      "Cross-platform student companion app for discovering hackathons, study circles, and campus club events with instant push reminders.",
    category: "mobile",
    requiredSkills: ["react native", "firebase", "ui design"],
    technologies: ["expo", "react native", "typescript", "firebase"],
    difficulty: "beginner",
    maxTeamSize: 4,
    status: "recruiting",
    githubRepo: "https://github.com/forgehub-demo/campusloop",
    liveLink: "",
  },
  {
    name: "ResumeLens AI Reviewer",
    description:
      "Automated resume feedback tool that checks ATS formatting, flags vague bullet points, and suggests concrete metric-driven rewrites.",
    category: "ai-ml",
    requiredSkills: ["python", "nlp", "fastapi", "react"],
    technologies: ["python", "fastapi", "pytorch", "react"],
    difficulty: "advanced",
    maxTeamSize: 5,
    status: "in-progress",
    githubRepo: "https://github.com/forgehub-demo/resumelens",
    liveLink: "",
  },
  {
    name: "PixelQuest Co-op Dungeon",
    description:
      "Two-player browser roguelike featuring procedurally generated rooms, retro pixel art, and low-latency WebSocket multiplayer sync.",
    category: "game",
    requiredSkills: ["typescript", "canvas", "websockets", "pixel art"],
    technologies: ["typescript", "vite", "socket.io", "html5 canvas"],
    difficulty: "intermediate",
    maxTeamSize: 4,
    status: "recruiting",
    githubRepo: "",
    liveLink: "",
  },
  {
    name: "TransitFlow Analytics",
    description:
      "Interactive city bus delay dashboard ingesting open GTFS feeds to visualize route reliability, peak bottlenecks, and wait trends.",
    category: "data",
    requiredSkills: ["python", "sql", "data visualization", "pandas"],
    technologies: ["python", "pandas", "postgresql", "plotly"],
    difficulty: "intermediate",
    maxTeamSize: 4,
    status: "in-progress",
    githubRepo: "https://github.com/forgehub-demo/transitflow",
    liveLink: "https://transitflow.example.com",
  },
  {
    name: "EnvGuard CLI",
    description:
      "Developer CLI that diffs local .env files against .env.example templates and blocks commits containing accidentally pasted secrets.",
    category: "devtools",
    requiredSkills: ["node.js", "cli", "testing", "security"],
    technologies: ["node.js", "commander", "vitest", "typescript"],
    difficulty: "beginner",
    maxTeamSize: 3,
    status: "completed",
    githubRepo: "https://github.com/forgehub-demo/envguard",
    liveLink: "",
  },
  {
    name: "GreenPulse Smart Planter",
    description:
      "ESP32 soil-moisture and light telemetry station sending hourly readings over MQTT to a responsive web care dashboard for indoor plants.",
    category: "iot",
    requiredSkills: ["c++", "esp32", "mqtt", "react"],
    technologies: ["arduino", "mqtt", "node.js", "react"],
    difficulty: "advanced",
    maxTeamSize: 4,
    status: "recruiting",
    githubRepo: "",
    liveLink: "",
  },
  {
    name: "OpenNotes Study Vault",
    description:
      "Collaborative markdown knowledge base for university cohorts featuring version history, instant search, and exam flashcard export.",
    category: "web",
    requiredSkills: ["react", "express", "mongodb", "markdown"],
    technologies: ["react", "node.js", "mongodb", "tailwindcss"],
    difficulty: "beginner",
    maxTeamSize: 6,
    status: "in-progress",
    githubRepo: "https://github.com/forgehub-demo/opennotes",
    liveLink: "https://opennotes.example.com",
  },
  {
    name: "FocusBuddy Habit Tracker",
    description:
      "Minimal Pomodoro and daily streak mobile app designed to help solo developers stay consistent on long-term portfolio builds.",
    category: "mobile",
    requiredSkills: ["flutter", "dart", "ui design"],
    technologies: ["flutter", "dart", "sqlite"],
    difficulty: "beginner",
    maxTeamSize: 3,
    status: "completed",
    githubRepo: "https://github.com/forgehub-demo/focusbuddy",
    liveLink: "",
  },
  {
    name: "CodeMentor RAG Bot",
    description:
      "Context-aware documentation assistant that indexes open-source READMEs and answers architecture questions with source line citations.",
    category: "ai-ml",
    requiredSkills: ["python", "rag", "embeddings", "backend"],
    technologies: ["python", "langchain", "postgres", "react"],
    difficulty: "advanced",
    maxTeamSize: 5,
    status: "recruiting",
    githubRepo: "https://github.com/forgehub-demo/codementor",
    liveLink: "",
  },
  {
    name: "MockSchema Studio",
    description:
      "Browser tool for generating realistic seeded JSON datasets and shareable fake REST endpoints straight from a Mongoose schema paste.",
    category: "devtools",
    requiredSkills: ["react", "node.js", "api design"],
    technologies: ["react", "express", "zod", "tailwindcss"],
    difficulty: "intermediate",
    maxTeamSize: 4,
    status: "recruiting",
    githubRepo: "https://github.com/forgehub-demo/mockschema",
    liveLink: "https://mockschema.example.com",
  },
  {
    name: "CivicMap Accessibility Guide",
    description:
      "Community-curated map highlighting wheelchair ramps, quiet workspaces, and accessible entrances across local neighborhoods and campuses.",
    category: "other",
    requiredSkills: ["accessibility", "maps", "frontend", "community"],
    technologies: ["react", "leaflet", "node.js", "mongodb"],
    difficulty: "intermediate",
    maxTeamSize: 8,
    status: "in-progress",
    githubRepo: "https://github.com/forgehub-demo/civicmap",
    liveLink: "",
  },
];

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  const owner = await User.findOne().sort({ createdAt: 1 });

  if (!owner) {
    console.log("No users found. Register a user first, then re-run seed:projects.");
    await mongoose.disconnect();
    process.exit(0);
  }

  let created = 0;
  for (const item of DEMO_PROJECTS) {
    const exists = await Project.findOne({ name: item.name, owner: owner._id });
    if (exists) continue;
    await Project.create({
      ...item,
      owner: owner._id,
      members: [owner._id],
      memberRoles: [{ user: owner._id, role: "other" }],
    });
    created += 1;
  }

  console.log(`Seed complete: created ${created} demo project(s) for ${owner.email}.`);
  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error("Seed failed:", error.message);
  await mongoose.disconnect();
  process.exit(1);
});
