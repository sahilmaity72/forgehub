import express from "express";
import { rateLimit } from "express-rate-limit";
import {
  forgotPassword,
  getMe,
  login,
  register,
  resendVerification,
  resetPassword,
  verifyEmail,
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

const recoveryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skip: () => process.env.NODE_ENV === "test",
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts. Please try again later." },
});

router.post("/register", register);
router.post("/login", login);
router.get("/me", protect, getMe);
router.post("/verify-email", recoveryLimiter, verifyEmail);
router.post("/resend-verification", protect, recoveryLimiter, resendVerification);
router.post("/forgot-password", recoveryLimiter, forgotPassword);
router.post("/reset-password", recoveryLimiter, resetPassword);

export default router;
