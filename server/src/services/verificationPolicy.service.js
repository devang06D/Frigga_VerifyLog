import {
  VERIFICATION_CHECKS,
  VERIFICATION_POLICIES,
  VERIFICATION_POLICY_VERSION
} from "../config/verification.config.js";

export const generateVerificationPolicy = (riskLevel) => {

  if (!Object.hasOwn(VERIFICATION_POLICIES, riskLevel)) {
    throw new Error("Invalid risk level");
  }

  const policy = VERIFICATION_POLICIES[riskLevel];

  const checklist = Object.entries(
    VERIFICATION_CHECKS
  )
    .filter(([checkId]) =>
      policy.required.includes(checkId) ||
      policy.optional.includes(checkId)
    )
    .map(([checkId, definition]) => {

      const required =
        policy.required.includes(checkId);

      return {
        checkId,
        label: definition.label,
        description: definition.description,
        weight: definition.weight,
        required,

        evidenceRequired: required,

        completed: false,
        evidence: "",
        completedBy: null,
        completedAt: null
      };
    });

  const totalApplicableWeight = checklist.reduce(
    (total, check) => total + check.weight,
    0
  );

  return {
    policyVersion: VERIFICATION_POLICY_VERSION,
    riskLevel,

    minimumCoverage: policy.minimumCoverage,

    independentReviewRequired: true,

    totalApplicableWeight,

    requiredCheckCount: checklist.filter(
      check => check.required
    ).length,

    optionalCheckCount: checklist.filter(
      check => !check.required
    ).length,

    checklist
  };
};