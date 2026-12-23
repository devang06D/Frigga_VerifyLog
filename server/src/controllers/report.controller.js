import mongoose from "mongoose";
import Activity from "../models/Activity.js";
import AuditLog from "../models/AuditLog.js";
import { parseAnalyticsFilters } from "../validators/analytics.validator.js";
import {
  buildActivityReportMarkdown,
  generateProjectReport,
  buildAiUsageReportMarkdown
} from "../services/report.service.js";

function sendMarkdownReport(res, { filename, content }) {
  res.setHeader("Content-Type", "text/markdown; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-store");
  return res.status(200).send(content);
}

// GET /api/teams/:teamId/projects/:projectId/activities/:activityId/report
export const getActivityReport = async (req, res) => {
  try {
    const { activityId } = req.params;
    if (!mongoose.isObjectIdOrHexString(activityId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid activity ID"
      });
    }

    const activity = await Activity.findOne({
      _id: activityId,
      team: req.team._id,
      project: req.project._id
    })
      .populate("createdBy", "name")
      .populate("review.reviewer", "name")
      .lean();

    if (!activity) {
      return res.status(404).json({
        success: false,
        message: "Activity not found"
      });
    }

    const auditLogs = await AuditLog.find({
      team: req.team._id,
      project: req.project._id,
      activity: activity._id
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate("actor", "name")
      .lean();

    const report = buildActivityReportMarkdown({
      team: req.team,
      project: req.project,
      activity,
      auditLogs
    });

    return sendMarkdownReport(res, report);
  } catch (error) {
    console.error("Activity report generation failed:", error.name);
    return res.status(500).json({
      success: false,
      message: "Unable to generate activity report"
    });
  }
};

// GET /api/teams/:teamId/projects/:projectId/report
export const getProjectReport = async (req, res) => {
  try {
    const parsed = parseAnalyticsFilters(req.query);
    if (!parsed.ok) {
      return res.status(400).json({
        success: false,
        message: "Invalid report filters",
        errors: parsed.errors
      });
    }

    const report = await generateProjectReport({
      team: req.team,
      project: req.project,
      filters: parsed.filters
    });

    return sendMarkdownReport(res, report);
  } catch (error) {
    console.error("Project report generation failed:", error.name);
    return res.status(500).json({
      success: false,
      message: "Unable to generate project report"
    });
  }
};

// POST /api/teams/:teamId/reports/ai-usage
export const createAiUsageReport = async (req, res) => {
  try {
    const uniqueIds = Array.from(new Set(req.body.activityIds));
    const objectIds = uniqueIds.map(id => new mongoose.Types.ObjectId(id));

    const activities = await Activity.find({
      _id: { $in: objectIds },
      team: req.team._id
    })
      .sort({ createdAt: 1 })
      .populate("project", "name")
      .populate("createdBy", "name")
      .populate("review.reviewer", "name")
      .lean();

    if (activities.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No matching activities found in this team"
      });
    }

    const report = buildAiUsageReportMarkdown({
      team: req.team,
      activities,
      title: req.body.title || "AI Usage Disclosure Report",
      notes: req.body.notes || ""
    });

    return sendMarkdownReport(res, report);
  } catch (error) {
    console.error("AI usage report generation failed:", error.name);
    return res.status(500).json({
      success: false,
      message: "Unable to generate AI usage report"
    });
  }
};
