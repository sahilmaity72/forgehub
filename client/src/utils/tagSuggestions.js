// Curated lowercase tag catalogs so autocomplete nudges users toward
// consistent names that match accurately in Smart Matching and filters.

export const SKILL_SUGGESTIONS = [
  // Languages
  "c", "c++", "c#", "javascript", "typescript", "python", "java", "go", "rust",
  "kotlin", "swift", "php", "ruby", "sql", "bash", "r", "dart",
  // Frontend
  "html", "css", "sass", "tailwindcss", "bootstrap", "react", "react.js",
  "next.js", "vue", "vue.js", "angular", "svelte", "vite", "redux",
  "framer motion", "three.js", "accessibility",
  // Backend & APIs
  "node", "node.js", "express", "express.js", "nestjs", "fastapi", "django",
  "flask", "spring boot", "rest api", "graphql", "socket.io", "websockets",
  "jwt", "oauth", "microservices",
  // Databases
  "mongodb", "mongoose", "postgres", "postgresql", "mysql", "sqlite", "redis",
  "dynamodb", "firebase", "firestore", "supabase", "prisma", "nosql",
  // DevOps, Cloud & Tooling
  "git", "github", "github actions", "docker", "kubernetes", "linux", "nginx",
  "aws", "gcp", "azure", "vercel", "render", "ci-cd", "terraform",
  // AI, ML & Data
  "machine learning", "deep learning", "nlp", "computer vision", "pytorch",
  "tensorflow", "scikit-learn", "pandas", "numpy", "opencv", "langchain",
  "data analysis", "data visualization",
  // Mobile & Cross-Platform
  "react native", "flutter", "android", "ios", "expo",
  // CS, Testing & Design
  "dsa", "algorithms", "system design", "oop", "testing", "vitest", "jest",
  "playwright", "cypress", "postman", "figma", "ui-ux", "api design",
  "security", "performance", "cloudinary",
];

export const INTEREST_SUGGESTIONS = [
  "web", "web development", "mobile", "mobile development", "ai-ml",
  "artificial intelligence", "machine learning", "data", "data science",
  "devtools", "developer tools", "iot", "game", "game development",
  "open source", "full stack development", "mern stack", "frontend engineering",
  "backend engineering", "competitive programming", "problem solving",
  "software engineering", "system design", "cloud computing", "devops",
  "cybersecurity", "ui-ux", "design systems", "accessibility", "blockchain",
  "web3", "automation", "hackathons", "edtech", "fintech", "healthtech",
  "climate tech", "productivity", "saas", "realtime apps", "collaboration",
  "apis", "databases", "distributed systems", "embedded systems",
];

/**
 * Filter and rank suggestions for a partial query:
 * 1. Exclude tags already selected.
 * 2. Prioritize prefix matches (e.g. "no" -> "node", "node.js") over mid-word matches.
 */
export function getTagSuggestions(query, pool = [], existingTags = [], limit = 6) {
  const q = typeof query === "string" ? query.trim().toLowerCase() : "";
  if (!q) return [];

  const existing = new Set((existingTags || []).map((t) => t.toLowerCase()));
  const prefix = [];
  const contains = [];

  for (const raw of pool) {
    const item = raw.toLowerCase();
    if (existing.has(item)) continue;
    if (item === q) continue;
    if (item.startsWith(q)) prefix.push(item);
    else if (item.includes(q)) contains.push(item);
  }

  return [...prefix, ...contains].slice(0, limit);
}

/**
 * Automatically pick skills vs interests catalog when callers don't pass one.
 */
export function pickDefaultPool(id = "", label = "") {
  const hint = `${id} ${label}`.toLowerCase();
  if (hint.includes("interest")) return INTEREST_SUGGESTIONS;
  return SKILL_SUGGESTIONS;
}
