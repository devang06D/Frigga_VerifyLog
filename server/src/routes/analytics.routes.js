import express from "express";
import {
  getOverview,
  getTrends,
  getInsights
} from "../controllers/analytics.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import {
  requireTeamMembership,
  requirePermission
} from "../middleware/team.middleware.js";
import { PERMISSIONS } from "../config/permissions.js";

const router = express.Router({
  mergeParams: true
});

router.use(authenticate);
router.use(requireTeamMembership);
router.use(requirePermission(PERMISSIONS.REPORT_READ));

router.get("/overview", getOverview);
router.get("/trends", getTrends);
router.get("/insights", getInsights);

export default router;
