import {
  RISK_LEVELS,
  RISK_RANK,
  CATEGORY_RISK,
  RISK_INDICATORS
} from "../config/risk.config.js";

const FILE_RULES = [
  {
    pattern:
      /(?:^|[\/._-])(?:auth|authentication|authorization|permissions|security|jwt|password|secrets?|credentials|rbac|oauth|login)(?:[\/._-]|$)/i,

    risk: RISK_LEVELS.CRITICAL,
    reason: "Authentication or security-related file"
  },

  {
    pattern:
      /(?:^|\/)(?:\.env(?:\.[^/]+)?|dockerfile|docker-compose[^/]*|\.github\/workflows\/.*)$/i,

    risk: RISK_LEVELS.CRITICAL,
    reason: "Infrastructure or environment configuration"
  },

  {
    pattern:
      /(?:^|[\/._-])(?:models?|database|db|migrations?|schemas?)(?:[\/._-]|$)/i,

    risk: RISK_LEVELS.HIGH,
    reason: "Database or schema-related file"
  },

  {
    pattern:
      /(?:^|[\/._-])(?:controllers?|routes?|services?|middleware|api)(?:[\/._-]|$)/i,

    risk: RISK_LEVELS.HIGH,
    reason: "Backend or API-related file"
  },

  {
    pattern:
      /(?:^|\/)(?:package\.json|package-lock\.json|yarn\.lock|pnpm-lock\.yaml)$/i,

    risk: RISK_LEVELS.HIGH,
    reason: "Dependency configuration file"
  },

  {
    pattern: /\.(jsx|tsx)$/i,

    risk: RISK_LEVELS.MEDIUM,
    reason: "Frontend component file"
  }
];

export const classifyRisk = ({
  category,
  filesTouched = [],
  indicators = {}
} = {}) => {

  const validCategory =
    Object.hasOwn(CATEGORY_RISK, category);

  const baseRisk = validCategory
    ? CATEGORY_RISK[category]
    : RISK_LEVELS.HIGH;

  let riskLevel = baseRisk;

  const reasons = [
    {
      source: "category",
      risk: baseRisk,
      message: validCategory
        ? `Category: ${category}`
        : "Unknown category requires additional caution"
    }
  ];

  const escalate = (risk, source, message) => {

    if (RISK_RANK[risk] > RISK_RANK[riskLevel]) {
      riskLevel = risk;
    }

    reasons.push({
      source,
      risk,
      message
    });
  };

  // Analyze modified file paths
  for (const file of filesTouched) {

    if (typeof file !== "string") continue;

    const normalizedFile = file
      .trim()
      .replace(/\\/g, "/")
      .toLowerCase();

    for (const rule of FILE_RULES) {

      if (rule.pattern.test(normalizedFile)) {

        escalate(
          rule.risk,
          "file",
          `${rule.reason}: ${file}`
        );
      }
    }
  }

  // Analyze declared impact indicators
  for (const [indicator, risk] of Object.entries(
    RISK_INDICATORS
  )) {

    if (indicators[indicator] === true) {

      escalate(
        risk,
        "indicator",
        `Risk indicator: ${indicator}`
      );
    }
  }

  return {
    category: validCategory ? category : "other",
    baseRisk,
    riskLevel,
    riskScore: RISK_RANK[riskLevel],
    escalated: riskLevel !== baseRisk,
    reasons,
    policyVersion: "1.0.0"
  };
};