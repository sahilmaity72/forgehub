import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  acceptRequest,
  getPendingCount,
  listMyRequests,
  rejectRequest,
  withdrawRequest,
} from "../controllers/requestController.js";

const router = express.Router();

// Every /api/requests route requires authentication.
router.use(protect);

// Declare /mine and /pending-count BEFORE any /:id route, otherwise Express
// treats "mine" or "pending-count" as an :id parameter.
router.get("/mine", listMyRequests);
router.get("/pending-count", getPendingCount);

router.patch("/:id/withdraw", withdrawRequest);
router.patch("/:id/accept", acceptRequest);
router.patch("/:id/reject", rejectRequest);

export default router;
