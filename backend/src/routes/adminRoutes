import express from "express";
import {
  getStats,
  getAllUsers,
  updateUserRole,
  getAllProblemsAdmin,
  togglePublish,
  getAllContestsAdmin,
  toggleContestPublish,
} from "../controllers/adminController.js";
import { protect, restrictTo } from "../middleware/authMiddleware.js";

const router = express.Router();

// All admin routes require login + admin role
router.use(protect, restrictTo("admin"));

router.get("/stats",                              getStats);
router.get("/users",                              getAllUsers);
router.put("/users/:id/role",                     updateUserRole);
router.get("/problems",                           getAllProblemsAdmin);
router.put("/problems/:slug/toggle-publish",      togglePublish);
router.get("/contests",                           getAllContestsAdmin);
router.put("/contests/:slug/toggle-publish",      toggleContestPublish);

export default router;