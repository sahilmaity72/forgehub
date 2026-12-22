import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  loadProject,
  requireMember,
  requireOwner,
} from "../middleware/projectAccess.js";
import {
  createProject,
  deleteProject,
  getMyProjects,
  getProject,
  getRecommendedProjects,
  listProjects,
  updateProject,
} from "../controllers/projectController.js";
import {
  createRequest,
  listProjectRequests,
} from "../controllers/requestController.js";
import {
  getTeam,
  removeMember,
  updateMemberRole,
} from "../controllers/teamController.js";

const router = express.Router();

// Every /api/projects route requires authentication.
router.use(protect);

// Declare /mine and /recommended BEFORE /:id, otherwise Express treats
// "mine" or "recommended" as an :id parameter and returns 400 "Invalid project ID".
router.get("/mine", getMyProjects);
router.get("/recommended", getRecommendedProjects);
router.get("/", listProjects);
router.post("/", createProject);
router.get("/:id", getProject);
router.patch("/:id", updateProject);
router.delete("/:id", deleteProject);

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

export default router;
