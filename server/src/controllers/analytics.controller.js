import { parseAnalyticsFilters } from "../validators/analytics.validator.js";
import {
  verifyProjectBelongsToTeam,
  getAnalyticsOverview,
  getAnalyticsTrends,
  getAnalyticsInsights
} from "../services/analytics.service.js";

async function resolveFilters(req, res) {
  const parsed = parseAnalyticsFilters(req.query);
  if (!parsed.ok) {
    res.status(400).json({
      success: false,
      message: "Invalid analytics filters",
      errors: parsed.errors
    });
    return null;
  }

  if (parsed.filters.projectId) {
    const project = await verifyProjectBelongsToTeam(req.team._id, parsed.filters.projectId);
    if (project === false) {
      res.status(404).json({
        success: false,
        message: "Project not found"
      });
      return null;
    }
  }

  return parsed.filters;
}

// GET /api/teams/:teamId/analytics/overview
export const getOverview = async (req, res) => {
  try {
    const filters = await resolveFilters(req, res);
    if (!filters) return;

    const data = await getAnalyticsOverview(req.team._id, filters);

    return res.status(200).json({
      success: true,
      data
    });
  } catch (error) {
    console.error("Analytics overview failed:", error.name);
    return res.status(500).json({
      success: false,
      message: "Unable to calculate analytics overview"
    });
  }
};

// GET /api/teams/:teamId/analytics/trends
export const getTrends = async (req, res) => {
  try {
    const filters = await resolveFilters(req, res);
    if (!filters) return;

    const data = await getAnalyticsTrends(req.team._id, filters);

    return res.status(200).json({
      success: true,
      data
    });
  } catch (error) {
    console.error("Analytics trends failed:", error.name);
    return res.status(500).json({
      success: false,
      message: "Unable to calculate analytics trends"
    });
  }
};

// GET /api/teams/:teamId/analytics/insights
export const getInsights = async (req, res) => {
  try {
    const filters = await resolveFilters(req, res);
    if (!filters) return;

    const data = await getAnalyticsInsights(req.team._id, filters);

    return res.status(200).json({
      success: true,
      data
    });
  } catch (error) {
    console.error("Analytics insights failed:", error.name);
    return res.status(500).json({
      success: false,
      message: "Unable to calculate engineering insights"
    });
  }
};
