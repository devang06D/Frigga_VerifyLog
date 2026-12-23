import mongoose from "mongoose";

import Activity from "../models/Activity.js";

import {
  ACTIVITY_STATUS
} from "../config/activity.config.js";

import {
  buildActivityAssessment,
  resetActivityVerification
} from "../services/activity.service.js";

import {
  recordAudit
} from "../services/audit.service.js";

import {
  AUDIT_ACTIONS
} from "../config/audit.config.js";

const fail = (res, status, message) => {

  return res.status(status).json({
    success: false,
    message
  });
};

const handleError = (res, error) => {

  if (error.name === "VersionError") {
    return fail(
      res,
      409,
      "Activity was modified. Refresh and try again."
    );
  }

  if (error.name === "ValidationError") {
    return fail(
      res,
      400,
      "Invalid activity data"
    );
  }

  console.error(
    "Activity operation failed:",
    error.name
  );

  return fail(
    res,
    500,
    "Activity operation failed"
  );
};

const findActivity = async (req, res) => {

  const { activityId } = req.params;

  if (
    !mongoose.isObjectIdOrHexString(activityId)
  ) {
    fail(res, 400, "Invalid activity ID");
    return null;
  }

  const activity = await Activity.findOne({
    _id: activityId,
    team: req.team._id,
    project: req.project._id
  });

  if (!activity) {
    fail(res, 404, "Activity not found");
    return null;
  }

  return activity;
};

const isCreator = (activity, user) => {

  return (
    activity.createdBy.toString() ===
    user._id.toString()
  );
};

// CREATE ACTIVITY
export const createActivity = async (req, res) => {

  try {

    const assessment = buildActivityAssessment({
      category: req.body.category,
      filesTouched: req.body.filesTouched,
      indicators: req.body.indicators
    });

    const activity = await Activity.create({
      ...req.body,

      team: req.team._id,
      project: req.project._id,
      createdBy: req.user._id,

      ...assessment
    });

    // Record audit event
    await recordAudit({
      req,
      activity,

      action: AUDIT_ACTIONS.ACTIVITY_CREATED,

      metadata: {
        riskLevel: activity.riskAssessment.riskLevel,
        category: activity.category,
        aiTool: activity.aiTool
      }
    });

    return res.status(201).json({
      success: true,
      message: "Activity created successfully",
      data: { activity }
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// Retrieve all activities belonging to a project
export const getActivities = async (req, res) => {

  try {

    const filter = {
      team: req.team._id,
      project: req.project._id,
      archived: false
    };

    const activities = await Activity.find(filter)
      .sort({ createdAt: -1 })
      .limit(100)
      .populate("createdBy", "name email")
      .populate("review.reviewer", "name");

    return res.status(200).json({
      success: true,

      data: {
        activities,
        count: activities.length
      }
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// GET SINGLE ACTIVITY
export const getActivity = async (
  req,
  res
) => {

  try {

    const activity = await findActivity(req, res);

    if (!activity) return;

    await activity.populate(
      "createdBy",
      "name email"
    );

    await activity.populate(
      "review.reviewer",
      "name"
    );

    return res.status(200).json({
      success: true,
      data: { activity }
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// UPDATE ACTIVITY
export const updateActivity = async (
  req,
  res
) => {

  try {

    const activity = await findActivity(req, res);

    if (!activity) return;

    if (!isCreator(activity, req.user)) {
      return fail(
        res,
        403,
        "Only the activity creator can modify it"
      );
    }

    if (activity.archived) {
      return fail(
        res,
        409,
        "Archived activities cannot be modified"
      );
    }

    if (
      ![
        ACTIVITY_STATUS.DRAFT,
        ACTIVITY_STATUS.IN_VERIFICATION
      ].includes(activity.status)
    ) {
      return fail(
        res,
        409,
        "Submitted or completed activities cannot be modified"
      );
    }

    const allowedFields = [
      "title",
      "aiTool",
      "customToolName",
      "promptSummary",
      "aiContribution",
      "manualChanges",
      "category",
      "filesTouched"
    ];

    for (const field of allowedFields) {

      if (req.body[field] !== undefined) {
        activity[field] = req.body[field];
      }
    }

    if (req.body.indicators !== undefined) {

      activity.indicators = {
        ...activity.indicators.toObject(),
        ...req.body.indicators
      };
    }

    if (activity.aiTool !== "Other") {
      activity.customToolName = "";
    }

    resetActivityVerification(activity);

    await activity.save();
    await recordAudit({
    req,
    activity,

    action: AUDIT_ACTIONS.ACTIVITY_UPDATED,

    metadata: {
        updatedFields: Object.keys(req.body),
        riskLevel: activity.riskAssessment.riskLevel,
        coverage: activity.coverage
    }
    });

    return res.status(200).json({
      success: true,

      message:
        "Activity updated and verification reset",

      data: { activity }
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ARCHIVE ACTIVITY
export const archiveActivity = async (
  req,
  res
) => {

  try {

    const activity = await findActivity(req, res);

    if (!activity) return;

    if (!isCreator(activity, req.user)) {
      return fail(
        res,
        403,
        "Only the activity creator can archive it"
      );
    }

    if (
      activity.status ===
      ACTIVITY_STATUS.PENDING_REVIEW
    ) {
      return fail(
        res,
        409,
        "Activities under review cannot be archived"
      );
    }

    activity.archived = true;

    await activity.save();
    await recordAudit({
    req,
    activity,

    action: AUDIT_ACTIONS.ACTIVITY_ARCHIVED,

    metadata: {
        status: activity.status,
        outcome: activity.outcome
    }
    });

    return res.status(200).json({
      success: true,
      message: "Activity archived successfully",
      data: { activity }
    });

  } catch (error) {
    return handleError(res, error);
  }
};