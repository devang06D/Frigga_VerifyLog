import express from "express";
import {
  getProjectRepository,
  getProjectCommits,
  getProjectCommit
} from "../controllers/github.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import {
  requireTeamMembership,
  requirePermission
} from "../middleware/team.middleware.js";
import { requireProjectAccess } from "../middleware/project.middleware.js";
import { PERMISSIONS } from "../config/permissions.js";

const router = express.Router({
  mergeParams: true
});

router.use(authenticate);
router.use(requireTeamMembership);
router.use(requireProjectAccess);

router.get(
  "/repository",
  requirePermission(PERMISSIONS.PROJECT_READ),
  getProjectRepository
);

router.get(
  "/commits",
  requirePermission(PERMISSIONS.PROJECT_READ),
  getProjectCommits
);

router.get(
  "/commits/:sha",
  requirePermission(PERMISSIONS.PROJECT_READ),
  getProjectCommit
);

export default router;
