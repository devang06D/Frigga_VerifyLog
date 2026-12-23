/**
 * Read-only client-side preview mirroring server/src/services/verificationWorkflow.service.js
 * and approvalGate.service.js.
 *
 * IMPORTANT: The backend remains the sole authority for coverage, submission readiness,
 * and approval gate enforcement. These helpers are strictly for UI hints and clear
 * explanations before the user submits an API request.
 */

export function isCheckSatisfied(check) {
  if (!check || check.completed !== true) return false;
  if (!check.completedBy || !check.completedAt) return false;
  const date = new Date(check.completedAt);
  if (Number.isNaN(date.getTime())) return false;
  if (check.evidenceRequired) {
    return typeof check.evidence === "string" && check.evidence.trim().length > 0;
  }
  return true;
}

export function getVerificationSummary(verification) {
  const checklist = Array.isArray(verification?.checklist)
    ? verification.checklist
    : [];

  let totalWeight = 0;
  let completedWeight = 0;
  let completedChecks = 0;
  let requiredChecks = 0;
  let completedRequiredChecks = 0;

  const missingRequiredChecks = [];
  const missingEvidence = [];
  let independentReviewCheck = null;

  for (const check of checklist) {
    const weight = Number(check.weight) || 0;
    totalWeight += weight;

    const satisfied = isCheckSatisfied(check);

    if (satisfied) {
      completedWeight += weight;
      completedChecks += 1;
    }

    if (check.checkId === "independent_review") {
      independentReviewCheck = check;
    }

    if (check.required) {
      requiredChecks += 1;
      if (satisfied) {
        completedRequiredChecks += 1;
      } else {
        missingRequiredChecks.push(check);
      }
    }

    if (
      check.completed &&
      check.evidenceRequired &&
      (typeof check.evidence !== "string" || !check.evidence.trim())
    ) {
      missingEvidence.push(check);
    }
  }

  // Projected submission readiness: simulates independent_review completed
  const irWeight = independentReviewCheck && !isCheckSatisfied(independentReviewCheck)
    ? Number(independentReviewCheck.weight) || 0
    : 0;

  const projectedCompletedWeight = completedWeight + irWeight;
  const projectedCoverage = totalWeight === 0
    ? 0
    : Number(((projectedCompletedWeight / totalWeight) * 100).toFixed(2));

  const missingNonReviewRequired = missingRequiredChecks.filter(
    check => check.checkId !== "independent_review"
  );

  const minimumCoverage = Number(verification?.minimumCoverage) || 0;

  const submissionBlockers = [];

  if (!independentReviewCheck) {
    submissionBlockers.push("Independent review check is missing from policy.");
  }

  if (missingNonReviewRequired.length > 0) {
    submissionBlockers.push(
      `Incomplete mandatory checks: ${missingNonReviewRequired.map(c => c.label).join(", ")}`
    );
  }

  if (missingEvidence.length > 0) {
    submissionBlockers.push(
      `Missing required evidence for: ${missingEvidence.map(c => c.label).join(", ")}`
    );
  }

  if (projectedCompletedWeight * 100 < minimumCoverage * totalWeight) {
    submissionBlockers.push(
      `Projected coverage (${projectedCoverage}%) is below the required minimum (${minimumCoverage}%).`
    );
  }

  return {
    totalChecks: checklist.length,
    completedChecks,
    requiredChecks,
    completedRequiredChecks,
    totalWeight,
    completedWeight,
    minimumCoverage,
    projectedCoverage,
    missingRequiredChecks,
    missingNonReviewRequired,
    missingEvidence,
    submissionEligible: submissionBlockers.length === 0,
    submissionBlockers,
    independentReviewCompleted: isCheckSatisfied(independentReviewCheck)
  };
}
