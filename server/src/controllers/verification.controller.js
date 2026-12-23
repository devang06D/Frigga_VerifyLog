import mongoose from "mongoose";
import Activity from "../models/Activity.js";

import {
  ACTIVITY_STATUS,
  ACTIVITY_OUTCOME
} from "../config/activity.config.js";

import {
  updateVerificationCheck,
  evaluateSubmissionReadiness,
  completeIndependentReview
} from "../services/verificationWorkflow.service.js";

import {
  evaluateReviewPermission
} from "../services/reviewPolicy.js";

import {
  recordAudit
} from "../services/audit.service.js";

import {
  AUDIT_ACTIONS
} from "../config/audit.config.js";

const fail = (res, status, message, details) =>
  res.status(status).json({
    success: false,
    message,
    ...(details ? { details } : {})
  });

const handleError = (res, error) => {

  if (error.name === "VersionError") {
    return fail(
      res, 409,
      "Activity changed. Refresh and retry."
    );
  }

  if (error.name === "ValidationError") {
    return fail(res, 400, "Invalid verification data");
  }

  console.error("Verification failed:", error.name);

  return fail(res, 500, "Verification operation failed");
};

const findActivity = async (req, res) => {

  if (
    !mongoose.isObjectIdOrHexString(
      req.params.activityId
    )
  ) {
    fail(res, 400, "Invalid activity ID");
    return null;
  }

  const activity = await Activity.findOne({
    _id: req.params.activityId,
    team: req.team._id,
    project: req.project._id,
    archived: false
  });

  if (!activity) {
    fail(res, 404, "Activity not found");
    return null;
  }

  return activity;
};

const isCreator = (activity, user) =>
  activity.createdBy.toString() ===
  user._id.toString();

const editable = activity => [
  ACTIVITY_STATUS.DRAFT,
  ACTIVITY_STATUS.IN_VERIFICATION
].includes(activity.status);

// UPDATE VERIFICATION CHECK
export const updateCheck = async (req, res) => {

  try {

    const activity = await findActivity(req, res);

    if (!activity) return;

    if (!isCreator(activity, req.user)) {
      return fail(res, 403, "Only the creator can verify");
    }

    if (!editable(activity)) {
      return fail(res, 409, "Activity is locked");
    }

    if (req.params.checkId === "independent_review") {
      return fail(res, 403, "Independent reviewer required");
    }

    let result;

    try {

      result = updateVerificationCheck({
        activity,
        checkId: req.params.checkId,
        completed: req.body.completed,
        evidence: req.body.evidence,
        userId: req.user._id
      });

    } catch (error) {
      return fail(res, 400, error.message);
    }

    activity.status =
      ACTIVITY_STATUS.IN_VERIFICATION;

    await activity.save();
    await recordAudit({
        req,
        activity,

        action: AUDIT_ACTIONS.CHECK_UPDATED,

        metadata: {
            checkId: req.params.checkId,
            completed: req.body.completed,
            coverage: activity.coverage
    }
    });

    return res.status(200).json({
      success: true,
      message: "Verification check updated",
      data: { activity, verificationResult: result }
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// SUBMIT FOR REVIEW
export const submitForReview = async (req, res) => {

  try {

    const activity = await findActivity(req, res);

    if (!activity) return;

    if (!isCreator(activity, req.user)) {
      return fail(res, 403, "Only the creator can submit");
    }

    if (!editable(activity)) {
      return fail(res, 409, "Activity cannot be submitted");
    }

    const readiness = evaluateSubmissionReadiness(
      activity.verification
    );

    if (!readiness.eligible) {
      return fail(
        res,
        409,
        "Verification requirements are incomplete",
        readiness
      );
    }

    activity.status =
      ACTIVITY_STATUS.PENDING_REVIEW;

    activity.submittedAt = new Date();

    await activity.save();
    await recordAudit({
        req,
        activity,

        action: AUDIT_ACTIONS.VERIFICATION_SUBMITTED,

        metadata: {
            status: activity.status,
            coverage: activity.coverage
        }
    });

    return res.status(200).json({
      success: true,
      message: "Activity submitted for independent review",
      data: { activity, readiness }
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// FINAL REVIEW DECISION
export const reviewActivity = async (req, res) => {

  try {

    const activity = await findActivity(req, res);

    if (!activity) return;

    if (
      activity.status !==
      ACTIVITY_STATUS.PENDING_REVIEW
    ) {
      return fail(
        res,
        409,
        "Activity is not awaiting review"
      );
    }

    const permission = evaluateReviewPermission({
      reviewerId: req.user._id,
      creatorId: activity.createdBy,
      reviewerRole: req.teamRole
    });

    if (!permission.allowed) {
      return fail(res, 403, permission.reason);
    }

    const { outcome, comments } = req.body;

    if (
      outcome === ACTIVITY_OUTCOME.MODIFIED_ACCEPTED &&
      !activity.manualChanges?.trim()
    ) {
      return fail(
        res,
        409,
        "Modified acceptance requires documented manual changes"
      );
    }

    if (outcome !== ACTIVITY_OUTCOME.REJECTED) {

      const gate = completeIndependentReview({
        activity,
        reviewerId: req.user._id,
        comments
      });

      if (!gate.eligible) {
        return fail(
          res,
          409,
          "Approval requirements are incomplete",
          gate
        );
      }
    }

    activity.review = {
      reviewer: req.user._id,
      comments,
      reviewedAt: new Date()
    };

    activity.status = ACTIVITY_STATUS.COMPLETED;
    activity.outcome = outcome;
    activity.completedAt = new Date();

    await activity.save();

    // Record audit event
    await recordAudit({
      req,
      activity,

      action: AUDIT_ACTIONS.REVIEW_COMPLETED,

      metadata: {
        outcome: activity.outcome,
        coverage: activity.coverage,
        status: activity.status
      }
    });

    return res.status(200).json({
      success: true,
      message: "Review decision recorded",
      data: { activity }
    });

  } catch (error) {
    return handleError(res, error);
  }
};