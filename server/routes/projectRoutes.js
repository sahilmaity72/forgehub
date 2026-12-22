import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  createProject,
  deleteProject,
  getMyProjects,
  getProject,
  getRecommendedProjects,
  listProjects,
  updateProject,
} from "../controllers/projectController.js";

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

export default router;
