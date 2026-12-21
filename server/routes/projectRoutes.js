import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  createProject,
  deleteProject,
  getMyProjects,
  getProject,
  listProjects,
  updateProject,
} from "../controllers/projectController.js";

const router = express.Router();

// Every /api/projects route requires authentication.
router.use(protect);

// Declare GET /mine BEFORE GET /:id, otherwise Express treats "mine" as an :id
// parameter and getProject fails with 400 "Invalid project ID".
router.get("/mine", getMyProjects);
router.get("/", listProjects);
router.post("/", createProject);
router.get("/:id", getProject);
router.patch("/:id", updateProject);
router.delete("/:id", deleteProject);

export default router;
