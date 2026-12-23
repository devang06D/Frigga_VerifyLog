import express from "express";
import { createAiUsageReport } from "../controllers/report.controller.js";
import { aiUsageReportSchema } from "../validators/report.validator.js";
import { authenticate } from "../middleware/auth.middleware.js";
import {
  requireTeamMembership,
  requirePermission
} from "../middleware/team.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { PERMISSIONS } from "../config/permissions.js";

const router = express.Router({
  mergeParams: true
});

router.use(authenticate);
router.use(requireTeamMembership);
router.use(requirePermission(PERMISSIONS.REPORT_READ));

router.post(
  "/ai-usage",
  validate(aiUsageReportSchema),
  createAiUsageReport
);

export default router;
