import express from "express";

import {
  createActivity,
  getActivities,
  getActivity,
  updateActivity,
  archiveActivity
} from "../controllers/activity.controller.js";

import {
  createActivitySchema,
  updateActivitySchema
} from "../validators/activity.validator.js";

import {
  authenticate
} from "../middleware/auth.middleware.js";

import {
  requireTeamMembership,
  requirePermission
} from "../middleware/team.middleware.js";

import {
  requireProjectAccess,
  requireActiveProject
} from "../middleware/project.middleware.js";

import {
  validate
} from "../middleware/validate.middleware.js";

import {
  PERMISSIONS
} from "../config/permissions.js";

import {
  updateCheck,
  submitForReview,
  reviewActivity
} from "../controllers/verification.controller.js";

import {
  updateCheckSchema,
  submitVerificationSchema,
  reviewActivitySchema
} from "../validators/verification.validator.js";

import {
  getActivityAuditLogs
} from "../controllers/audit.controller.js";

import {
  linkActivityCommit
} from "../controllers/github.controller.js";

import {
  linkCommitSchema
} from "../validators/github.validator.js";

import {
  getActivityRecommendations,
  createActivityRecommendations
} from "../controllers/recommendation.controller.js";

import {
  generateRecommendationSchema
} from "../validators/recommendation.validator.js";

import {
  getActivityReport
} from "../controllers/report.controller.js";

import { rateLimit } from "express-rate-limit";

const recommendationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many AI recommendation requests. Please wait before retrying.",
    code: "RECOMMENDATION_RATE_LIMITED"
  }
});


const router = express.Router({
  mergeParams: true
});

router.use(authenticate);
router.use(requireTeamMembership);
router.use(requireProjectAccess);

router.post(
  "/",
  requirePermission(PERMISSIONS.ACTIVITY_CREATE),
  requireActiveProject,
  validate(createActivitySchema),
  createActivity
);

router.get(
  "/",
  requirePermission(PERMISSIONS.ACTIVITY_READ),
  getActivities
);

router.get(
  "/:activityId",
  requirePermission(PERMISSIONS.ACTIVITY_READ),
  getActivity
);

router.patch(
  "/:activityId",
  requirePermission(PERMISSIONS.ACTIVITY_UPDATE),
  requireActiveProject,
  validate(updateActivitySchema),
  updateActivity
);

router.patch(
  "/:activityId/archive",
  requirePermission(PERMISSIONS.ACTIVITY_UPDATE),
  requireActiveProject,
  archiveActivity
);

router.patch(
  "/:activityId/checks/:checkId",
  requirePermission(PERMISSIONS.VERIFICATION_SUBMIT),
  requireActiveProject,
  validate(updateCheckSchema),
  updateCheck
);

router.post(
  "/:activityId/submit",
  requirePermission(PERMISSIONS.VERIFICATION_SUBMIT),
  requireActiveProject,
  validate(submitVerificationSchema),
  submitForReview
);

router.post(
  "/:activityId/review",
  requirePermission(PERMISSIONS.ACTIVITY_REVIEW),
  requireActiveProject,
  validate(reviewActivitySchema),
  reviewActivity
);

router.get(
  "/:activityId/audit",
  requirePermission(PERMISSIONS.ACTIVITY_READ),
  getActivityAuditLogs
);

router.post(
  "/:activityId/github/commit",
  requirePermission(PERMISSIONS.ACTIVITY_UPDATE),
  requireActiveProject,
  validate(linkCommitSchema),
  linkActivityCommit
);

router.get(
  "/:activityId/recommendations",
  requirePermission(PERMISSIONS.ACTIVITY_READ),
  getActivityRecommendations
);

router.post(
  "/:activityId/recommendations",
  recommendationLimiter,
  requirePermission(PERMISSIONS.ACTIVITY_READ),
  validate(generateRecommendationSchema),
  createActivityRecommendations
);

router.get(
  "/:activityId/report",
  requirePermission(PERMISSIONS.REPORT_READ),
  getActivityReport
);

export default router;