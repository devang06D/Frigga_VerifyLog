import {
  classifyRisk
} from "./risk.service.js";

import {
  generateVerificationPolicy
} from "./verificationPolicy.service.js";

import {
  calculateCoverage
} from "./coverage.service.js";

import {
  ACTIVITY_STATUS,
  ACTIVITY_OUTCOME
} from "../config/activity.config.js";

export const buildActivityAssessment = ({
  category,
  filesTouched = [],
  indicators = {}
}) => {

  const riskAssessment = classifyRisk({
    category,
    filesTouched,
    indicators
  });

  const verification = generateVerificationPolicy(
    riskAssessment.riskLevel
  );

  const result = calculateCoverage(
    verification.checklist
  );

  return {
    riskAssessment,
    verification,
    coverage: result.coverage
  };
};

export const resetActivityVerification = (
  activity
) => {

  const assessment = buildActivityAssessment({
    category: activity.category,

    filesTouched: activity.filesTouched,

    indicators:
      activity.indicators?.toObject?.() ||
      activity.indicators ||
      {}
  });

  activity.riskAssessment =
    assessment.riskAssessment;

  activity.verification =
    assessment.verification;

  activity.coverage = 0;

  activity.status = ACTIVITY_STATUS.DRAFT;

  activity.outcome = ACTIVITY_OUTCOME.PENDING;

  activity.review = {
    reviewer: null,
    comments: "",
    reviewedAt: null
  };

  activity.submittedAt = null;
  activity.completedAt = null;

  return activity;
};