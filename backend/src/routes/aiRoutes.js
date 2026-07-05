import express from "express";
import rateLimit from "express-rate-limit";
import {
  codeReview,
  complexityAnalysis,
  getHint,
  explainWrongAnswer,
  explainError,
  generateTestCases,
  dryRun,
} from "../controllers/aiController.js";
import { protect } from "../middleware/authMiddleware.js";

// 20 AI requests per hour per user
const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20,
  keyGenerator: (req) => req.user?.id ?? "anonymous",
  skip: (req) => !req.user,
  message: {
    success: false,
    message: "You have used all 20 AI requests for this hour. Please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const router = express.Router();

// Apply rate limiter to all AI routes
router.post("/review",                protect, aiLimiter, codeReview);
router.post("/complexity",            protect, aiLimiter, complexityAnalysis);
router.post("/hint",                  protect, aiLimiter, getHint);
router.post("/explain-wrong-answer",  protect, aiLimiter, explainWrongAnswer);
router.post("/explain-error",         protect, aiLimiter, explainError);
router.post("/generate-test-cases",   protect, aiLimiter, generateTestCases);
router.post("/dry-run",               protect, aiLimiter, dryRun);

export default router;