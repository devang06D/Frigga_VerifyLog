import AuditLog from "../models/AuditLog.js";

import {
  AUDIT_ACTIONS
} from "../config/audit.config.js";

const ALLOWED_METADATA = {
  [AUDIT_ACTIONS.ACTIVITY_CREATED]: [
    "riskLevel",
    "category",
    "aiTool"
  ],

  [AUDIT_ACTIONS.ACTIVITY_UPDATED]: [
    "updatedFields",
    "riskLevel",
    "coverage"
  ],

  [AUDIT_ACTIONS.ACTIVITY_ARCHIVED]: [
    "status",
    "outcome"
  ],

  [AUDIT_ACTIONS.CHECK_UPDATED]: [
    "checkId",
    "completed",
    "coverage"
  ],

  [AUDIT_ACTIONS.VERIFICATION_SUBMITTED]: [
    "status",
    "coverage"
  ],

  [AUDIT_ACTIONS.REVIEW_COMPLETED]: [
    "outcome",
    "coverage",
    "status"
  ],

  [AUDIT_ACTIONS.GITHUB_COMMIT_LINKED]: [
    "repositoryFullName",
    "sha",
    "changedFilesCount",
    "filesSynced",
    "verificationReset"
  ],

  [AUDIT_ACTIONS.RECOMMENDATION_GENERATED]: [
    "provider",
    "model",
    "promptVersion",
    "contextFingerprint"
  ]
};

export const sanitizeAuditMetadata = (
  action,
  metadata = {}
) => {

  const allowed = ALLOWED_METADATA[action] || [];

  return Object.fromEntries(
    Object.entries(metadata).filter(
      ([key]) => allowed.includes(key)
    )
  );
};

export const recordAudit = async ({
  req,
  activity,
  action,
  metadata = {}
}) => {

  try {

    await AuditLog.create({
      team: req.team._id,
      project: req.project._id,
      activity: activity._id,
      actor: req.user._id,
      actorRole: req.teamRole,
      action,

      metadata: sanitizeAuditMetadata(
        action,
        metadata
      )
    });

    return true;

  } catch (error) {

    console.error(
      "Audit logging failed:",
      action,
      error.name
    );

    return false;
  }
};