export const VERIFICATION_POLICY_VERSION = "1.0.0";

export const VERIFICATION_CHECKS = Object.freeze({
  independent_review: {
    label: "Independent review",
    description: "Review AI-assisted changes for correctness and quality",
    weight: 20
  },

  manual_testing: {
    label: "Manual testing",
    description: "Manually verify the expected functionality",
    weight: 15
  },

  automated_testing: {
    label: "Automated testing",
    description: "Execute relevant automated tests",
    weight: 25
  },

  edge_cases: {
    label: "Edge case validation",
    description: "Test boundary conditions and failure scenarios",
    weight: 15
  },

  security_review: {
    label: "Security review",
    description: "Review security and data protection implications",
    weight: 15
  },

  supporting_evidence: {
    label: "Supporting evidence",
    description: "Provide test results, references or verification notes",
    weight: 10
  }
});

export const VERIFICATION_POLICIES = Object.freeze({
  low: {
    minimumCoverage: 60,

    required: [
      "independent_review",
      "supporting_evidence"
    ],

    optional: [
      "manual_testing"
    ]
  },

  medium: {
    minimumCoverage: 75,

    required: [
      "independent_review",
      "manual_testing",
      "supporting_evidence"
    ],

    optional: [
      "automated_testing",
      "edge_cases"
    ]
  },

  high: {
    minimumCoverage: 85,

    required: [
      "independent_review",
      "manual_testing",
      "automated_testing",
      "edge_cases",
      "supporting_evidence"
    ],

    optional: [
      "security_review"
    ]
  },

  critical: {
    minimumCoverage: 100,

    required: [
      "independent_review",
      "manual_testing",
      "automated_testing",
      "edge_cases",
      "security_review",
      "supporting_evidence"
    ],

    optional: []
  }
});