import {
  calculateCoverage
} from "./coverage.service.js";

import {
  evaluateApprovalGate
} from "./approvalGate.service.js";

export const updateVerificationCheck = ({
  activity,
  checkId,
  completed,
  evidence,
  userId
}) => {

  if (checkId === "independent_review") {
    throw new Error(
      "Independent review cannot be completed by the creator"
    );
  }

  const check = activity.verification.checklist.find(
    item => item.checkId === checkId
  );

  if (!check) {
    throw new Error("Verification check not found");
  }

  if (
    completed &&
    check.evidenceRequired &&
    !evidence?.trim()
  ) {
    throw new Error("Supporting evidence is required");
  }

  check.completed = completed;
  check.evidence = completed ? evidence : "";
  check.completedBy = completed ? userId : null;
  check.completedAt = completed ? new Date() : null;

  const result = calculateCoverage(
    activity.verification.checklist
  );

  activity.coverage = result.coverage;

  return result;
};

// Predict whether acceptance would be possible
// after a valid independent review.
export const evaluateSubmissionReadiness = (
  verification
) => {

  const snapshot = verification.toObject
    ? verification.toObject()
    : structuredClone(verification);

  const reviewCheck = snapshot.checklist.find(
    check => check.checkId === "independent_review"
  );

  if (!reviewCheck) {
    return {
      eligible: false,
      blockers: ["Independent review check is missing"]
    };
  }

  // Simulation only: never persisted.
  Object.assign(reviewCheck, {
    completed: true,
    evidence: "Hypothetical independent review",
    completedBy: "507f1f77bcf86cd799439011",
    completedAt: new Date()
  });

  const result = evaluateApprovalGate(snapshot);

  return {
    ...result,
    projectedCoverage: result.coverage
  };
};

export const completeIndependentReview = ({
  activity,
  reviewerId,
  comments
}) => {

  if (
    reviewerId.toString() ===
    activity.createdBy.toString()
  ) {
    throw new Error("Self-review is not allowed");
  }

  const check = activity.verification.checklist.find(
    item => item.checkId === "independent_review"
  );

  if (!check) {
    throw new Error("Independent review check is missing");
  }

  check.completed = true;
  check.evidence = comments;
  check.completedBy = reviewerId;
  check.completedAt = new Date();

  const result = calculateCoverage(
    activity.verification.checklist
  );

  activity.coverage = result.coverage;

  return evaluateApprovalGate(
    activity.verification
  );
};