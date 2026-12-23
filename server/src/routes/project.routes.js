import express from "express";

import {
  createProject,
  getProjects,
  getProject,
  updateProject
} from "../controllers/project.controller.js";

import {
  createProjectSchema,
  updateProjectSchema
} from "../validators/project.validator.js";

import {
  authenticate
} from "../middleware/auth.middleware.js";

import {
  requireTeamMembership,
  requirePermission
} from "../middleware/team.middleware.js";

import {
  validate
} from "../middleware/validate.middleware.js";

import {
  requireProjectAccess
} from "../middleware/project.middleware.js";

import {
  getProjectReport
} from "../controllers/report.controller.js";

import {
  PERMISSIONS
} from "../config/permissions.js";

const router = express.Router({
  mergeParams: true
});

router.use(authenticate);
router.use(requireTeamMembership);

router.post(
  "/",
  requirePermission(PERMISSIONS.PROJECT_CREATE),
  validate(createProjectSchema),
  createProject
);

router.get(
  "/",
  requirePermission(PERMISSIONS.PROJECT_READ),
  getProjects
);

router.get(
  "/:projectId",
  requirePermission(PERMISSIONS.PROJECT_READ),
  getProject
);

router.get(
  "/:projectId/report",
  requirePermission(PERMISSIONS.REPORT_READ),
  requireProjectAccess,
  getProjectReport
);

router.patch(
  "/:projectId",
  requirePermission(PERMISSIONS.PROJECT_UPDATE),
  validate(updateProjectSchema),
  updateProject
);

export default router;