import {
  calculateCoverage
} from "./coverage.service.js";

export const evaluateApprovalGate = (verification) => {

  if (
    !verification ||
    !Array.isArray(verification.checklist) ||
    verification.checklist.length === 0
  ) {
    return {
      eligible: false,
      coverage: 0,
      blockers: [
        "Verification policy is missing"
      ]
    };
  }

  const result = calculateCoverage(
    verification.checklist
  );

  const blockers = [];

  const minimumCoverage =
    verification.minimumCoverage;

  if (
    !Number.isFinite(minimumCoverage) ||
    minimumCoverage < 0 ||
    minimumCoverage > 100
  ) {
    blockers.push(
      "Invalid minimum coverage requirement"
    );
  }

  if (
    result.totalWeight !==
    verification.totalApplicableWeight
  ) {
    blockers.push(
      "Verification policy weight mismatch"
    );
  }

  if (
    result.requiredChecks !==
    verification.requiredCheckCount
  ) {
    blockers.push(
      "Mandatory check count mismatch"
    );
  }

  if (
    result.totalChecks - result.requiredChecks !==
    verification.optionalCheckCount
  ) {
    blockers.push(
      "Optional check count mismatch"
    );
  }

  // Compare unrounded values for the approval threshold.
  if (
    result.completedWeight * 100 <
    minimumCoverage * result.totalWeight
  ) {
    blockers.push(
      `Minimum coverage of ${minimumCoverage}% not achieved`
    );
  }

  if (!result.allRequiredCompleted) {
    blockers.push(
      "Mandatory verification checks are incomplete"
    );
  }

  if (result.missingEvidence.length > 0) {
    blockers.push(
      "Required supporting evidence is missing"
    );
  }

  const independentReview =
    verification.checklist.find(
      check =>
        check.checkId === "independent_review"
    );

  if (
    verification.independentReviewRequired !== true ||
    !independentReview ||
    !independentReview.required
  ) {
    blockers.push(
      "Independent review policy is invalid"
    );
  }

  return {
    ...result,

    minimumCoverage,

    eligible: blockers.length === 0,

    blockers
  };
};