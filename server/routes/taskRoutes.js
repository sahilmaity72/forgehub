import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { getMyTasks } from "../controllers/taskController.js";

const router = express.Router();

// Every /api/tasks route requires authentication.
router.use(protect);

// Static route mounted before any future /:id route so "mine" is never parsed as an ID.
router.get("/mine", getMyTasks);

export default router;
