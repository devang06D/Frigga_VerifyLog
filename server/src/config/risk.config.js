export const RISK_LEVELS = Object.freeze({
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
  CRITICAL: "critical"
});

export const RISK_RANK = Object.freeze({
  low: 1,
  medium: 2,
  high: 3,
  critical: 4
});

export const CATEGORY_RISK = Object.freeze({
  documentation: RISK_LEVELS.LOW,
  ui_styling: RISK_LEVELS.LOW,

  frontend: RISK_LEVELS.MEDIUM,
  refactoring: RISK_LEVELS.MEDIUM,
  testing: RISK_LEVELS.MEDIUM,

  backend: RISK_LEVELS.HIGH,
  api: RISK_LEVELS.HIGH,
  database: RISK_LEVELS.HIGH,

  authentication: RISK_LEVELS.CRITICAL,
  security: RISK_LEVELS.CRITICAL,
  infrastructure: RISK_LEVELS.CRITICAL,

  other: RISK_LEVELS.HIGH
});

export const ACTIVITY_CATEGORIES = Object.freeze(
  Object.keys(CATEGORY_RISK)
);

export const RISK_INDICATORS = Object.freeze({
  handlesSensitiveData: RISK_LEVELS.CRITICAL,
  modifiesAccessControl: RISK_LEVELS.CRITICAL,
  affectsProduction: RISK_LEVELS.CRITICAL,
  modifiesDatabaseSchema: RISK_LEVELS.HIGH,
  changesBusinessLogic: RISK_LEVELS.HIGH,
  introducesDependency: RISK_LEVELS.HIGH
});