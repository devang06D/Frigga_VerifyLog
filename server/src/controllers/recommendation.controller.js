import mongoose from "mongoose";
import Activity from "../models/Activity.js";
import Recommendation from "../models/Recommendation.js";
import { AUDIT_ACTIONS } from "../config/audit.config.js";
import {
  getGeminiConfig,
  generateVerificationRecommendations,
  GeminiServiceError
} from "../services/gemini.service.js";
import {
  computeContextFingerprint,
  isRecommendationStale
} from "../services/recommendation.service.js";
import { recordAudit } from "../services/audit.service.js";

const findActivity = async (req, res) => {
  const { activityId } = req.params;

  if (!mongoose.isObjectIdOrHexString(activityId)) {
    res.status(400).json({
      success: false,
      message: "Invalid activity ID"
    });
    return null;
  }

  const activity = await Activity.findOne({
    _id: activityId,
    team: req.team._id,
    project: req.project._id
  });

  if (!activity) {
    res.status(404).json({
      success: false,
      message: "Activity not found"
    });
    return null;
  }

  return activity;
};

const formatRecommendationResponse = (doc, activity) => {
  if (!doc) return null;
  const plain = typeof doc.toObject === "function" ? doc.toObject() : doc;
  return {
    id: plain._id?.toString?.() || plain.id,
    provider: plain.provider,
    model: plain.model,
    promptVersion: plain.promptVersion,
    createdAt: plain.createdAt,
    stale: isRecommendationStale(plain, activity),
    output: plain.output
  };
};

// GET /api/teams/:teamId/projects/:projectId/activities/:activityId/recommendations
export const getActivityRecommendations = async (req, res) => {
  try {
    const activity = await findActivity(req, res);
    if (!activity) return;

    const config = getGeminiConfig();

    const latest = await Recommendation.findOne({
      team: req.team._id,
      project: req.project._id,
      activity: activity._id
    }).sort({ createdAt: -1, _id: -1 });

    return res.status(200).json({
      success: true,
      data: {
        configured: config.configured,
        model: config.model,
        recommendation: formatRecommendationResponse(latest, activity)
      }
    });
  } catch (error) {
    console.error("Recommendation retrieval failed:", error.name);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve AI recommendations"
    });
  }
};

// POST /api/teams/:teamId/projects/:projectId/activities/:activityId/recommendations
export const createActivityRecommendations = async (req, res) => {
  try {
    const activity = await findActivity(req, res);
    if (!activity) return;

    const config = getGeminiConfig();
    const forceRefresh = Boolean(req.body?.forceRefresh);
    const currentFingerprint = computeContextFingerprint(activity);

    if (!forceRefresh) {
      const cached = await Recommendation.findOne({
        team: req.team._id,
        project: req.project._id,
        activity: activity._id,
        contextFingerprint: currentFingerprint
      }).sort({ createdAt: -1, _id: -1 });

      if (cached) {
        return res.status(200).json({
          success: true,
          message: "Loaded cached AI verification recommendations",
          data: {
            configured: config.configured,
            cached: true,
            recommendation: formatRecommendationResponse(cached, activity)
          }
        });
      }
    }

    const generated = await generateVerificationRecommendations(activity);

    const saved = await Recommendation.create({
      team: req.team._id,
      project: req.project._id,
      activity: activity._id,
      requestedBy: req.user._id,
      provider: generated.provider,
      model: generated.model,
      promptVersion: generated.promptVersion,
      contextFingerprint: currentFingerprint,
      output: generated.output
    });

    await recordAudit({
      req,
      activity,
      action: AUDIT_ACTIONS.RECOMMENDATION_GENERATED,
      metadata: {
        provider: generated.provider,
        model: generated.model,
        promptVersion: generated.promptVersion,
        contextFingerprint: currentFingerprint.slice(0, 16)
      }
    });

    return res.status(201).json({
      success: true,
      message: "AI verification recommendations generated",
      data: {
        configured: true,
        cached: false,
        recommendation: formatRecommendationResponse(saved, activity)
      }
    });
  } catch (error) {
    if (error instanceof GeminiServiceError) {
      return res.status(error.status).json({
        success: false,
        message: error.message,
        code: error.code
      });
    }

    console.error("Recommendation generation failed:", error.name);
    return res.status(500).json({
      success: false,
      message: "Unable to generate AI verification recommendations"
    });
  }
};
