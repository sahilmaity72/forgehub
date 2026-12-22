import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { githubRateLimit } from "../middleware/githubRateLimit.js";
import {
  getGithubRepo,
  getGithubUser,
  getGithubUserRepos,
} from "../controllers/githubController.js";

const router = express.Router();

// Every GitHub proxy route requires authentication and shares the per-user 30/min bucket.
router.use(protect, githubRateLimit);

router.get("/users/:username/repos", getGithubUserRepos);
router.get("/users/:username", getGithubUser);
router.get("/repos/:owner/:repo", getGithubRepo);

export default router;
