import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  loadProject,
  requireMember,
  requireOwner,
} from "../middleware/projectAccess.js";
import {
  connectProjectGithub,
  createProject,
  deleteProject,
  disconnectProjectGithub,
  getMyProjects,
  getProject,
  getProjectGithub,
  getRecommendedDevelopers,
  getRecommendedProjects,
  getTrendingProjects,
  listProjects,
  publishProject,
  unpublishProject,
  updateProject,
} from "../controllers/projectController.js";
import {
  bookmarkProject,
  listSavedProjects,
  unbookmarkProject,
} from "../controllers/projectBookmarkController.js";
import {
  createRequest,
  listProjectRequests,
} from "../controllers/requestController.js";
import {
  getTeam,
  removeMember,
  updateMemberRole,
} from "../controllers/teamController.js";
import {
  createTask,
  deleteTask,
  getTaskStats,
  listTasks,
  moveTask,
  updateTask,
} from "../controllers/taskController.js";
import { listMessages } from "../controllers/messageController.js";
import { handleScreenshotUpload } from "../middleware/screenshotUpload.js";
import {
  deleteOwnerShowcase,
  deleteShowcaseScreenshot,
  getOwnerShowcase,
  publishOwnerShowcase,
  reorderShowcaseScreenshots,
  saveOwnerShowcase,
  unpublishOwnerShowcase,
  updateMyShowcaseVisibility,
  updateShowcaseScreenshot,
  uploadShowcaseScreenshot,
} from "../controllers/showcaseOwnerController.js";

const router = express.Router();

// Every /api/projects route requires authentication.
router.use(protect);

// Declare static paths BEFORE /:id so Express doesn't treat them as IDs.
router.get("/mine", getMyProjects);
router.get("/recommended", getRecommendedProjects);
router.get("/trending", getTrendingProjects);
router.get("/bookmarks/mine", listSavedProjects);
router.get("/", listProjects);
router.post("/", createProject);
router.get("/:id", getProject);
router.patch("/:id", updateProject);
router.delete("/:id", deleteProject);
router.put("/:id/bookmark", bookmarkProject);
router.delete("/:id/bookmark", unbookmarkProject);
router.post("/:id/publish", loadProject, requireOwner, publishProject);
router.post("/:id/unpublish", loadProject, requireOwner, unpublishProject);
router.get("/:id/recommended-developers", loadProject, requireMember, getRecommendedDevelopers);

// Project-scoped collaboration & team routes
router.post("/:id/requests", loadProject, createRequest);
router.get("/:id/requests", loadProject, requireOwner, listProjectRequests);
router.get("/:id/team", loadProject, requireMember, getTeam);
router.patch(
  "/:id/team/:userId/role",
  loadProject,
  requireMember,
  updateMemberRole
);
router.delete(
  "/:id/team/:userId",
  loadProject,
  requireMember,
  removeMember
);

// Project-scoped task routes (all require team membership).
// Declare /tasks/stats BEFORE any /:taskId route so "stats" isn't treated as a task ID.
router.get("/:id/tasks/stats", loadProject, requireMember, getTaskStats);
router.get("/:id/tasks", loadProject, requireMember, listTasks);
router.post("/:id/tasks", loadProject, requireMember, createTask);
router.patch("/:id/tasks/:taskId/move", loadProject, requireMember, moveTask);
router.patch("/:id/tasks/:taskId", loadProject, requireMember, updateTask);
router.delete("/:id/tasks/:taskId", loadProject, requireMember, deleteTask);

// Project-scoped chat history (members only)
router.get("/:id/messages", loadProject, requireMember, listMessages);

// Project-scoped GitHub repository link
router.get("/:id/github", loadProject, getProjectGithub);
router.put("/:id/github", loadProject, requireOwner, connectProjectGithub);
router.delete("/:id/github", loadProject, requireOwner, disconnectProjectGithub);

// Project-scoped showcase owner routes (plus member-only visibility toggle)
router.get("/:id/showcase", loadProject, requireOwner, getOwnerShowcase);
router.put("/:id/showcase", loadProject, requireOwner, saveOwnerShowcase);
router.delete("/:id/showcase", loadProject, requireOwner, deleteOwnerShowcase);
router.post("/:id/showcase/publish", loadProject, requireOwner, publishOwnerShowcase);
router.post("/:id/showcase/unpublish", loadProject, requireOwner, unpublishOwnerShowcase);
router.patch("/:id/showcase/visibility", loadProject, requireMember, updateMyShowcaseVisibility);
router.put("/:id/showcase/screenshots/order", loadProject, requireOwner, reorderShowcaseScreenshots);
router.post("/:id/showcase/screenshots", loadProject, requireOwner, handleScreenshotUpload, uploadShowcaseScreenshot);
router.patch("/:id/showcase/screenshots/:shotId", loadProject, requireOwner, updateShowcaseScreenshot);
router.delete("/:id/showcase/screenshots/:shotId", loadProject, requireOwner, deleteShowcaseScreenshot);

export default router;
