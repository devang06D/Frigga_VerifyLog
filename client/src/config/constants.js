export const TEAM_ROLES = Object.freeze({
  OWNER: "owner",
  DEVELOPER: "developer",
  REVIEWER: "reviewer"
});

export const PERMISSIONS = Object.freeze({
  PROJECT_READ: "project:read",
  PROJECT_CREATE: "project:create",
  PROJECT_UPDATE: "project:update",
  ACTIVITY_READ: "activity:read",
  ACTIVITY_CREATE: "activity:create",
  ACTIVITY_UPDATE: "activity:update",
  VERIFICATION_SUBMIT: "verification:submit",
  ACTIVITY_REVIEW: "activity:review",
  MEMBER_MANAGE: "member:manage",
  REPORT_READ: "report:read"
});

const ROLE_PERMISSIONS = {
  [TEAM_ROLES.OWNER]: Object.values(PERMISSIONS),
  [TEAM_ROLES.DEVELOPER]: [
    PERMISSIONS.PROJECT_READ,
    PERMISSIONS.ACTIVITY_READ,
    PERMISSIONS.ACTIVITY_CREATE,
    PERMISSIONS.ACTIVITY_UPDATE,
    PERMISSIONS.VERIFICATION_SUBMIT,
    PERMISSIONS.REPORT_READ
  ],
  [TEAM_ROLES.REVIEWER]: [
    PERMISSIONS.PROJECT_READ,
    PERMISSIONS.ACTIVITY_READ,
    PERMISSIONS.ACTIVITY_REVIEW,
    PERMISSIONS.REPORT_READ
  ]
};

export function hasRolePermission(role, permission) {
  if (!role || !Object.hasOwn(ROLE_PERMISSIONS, role)) {
    return false;
  }
  return ROLE_PERMISSIONS[role].includes(permission);
}

export const PERMISSION_LABELS = Object.freeze([
  { key: PERMISSIONS.PROJECT_READ, label: "View projects" },
  { key: PERMISSIONS.PROJECT_CREATE, label: "Create projects" },
  { key: PERMISSIONS.PROJECT_UPDATE, label: "Update & archive projects" },
  { key: PERMISSIONS.ACTIVITY_READ, label: "View AI activities & audit logs" },
  { key: PERMISSIONS.ACTIVITY_CREATE, label: "Create AI activities" },
  { key: PERMISSIONS.ACTIVITY_UPDATE, label: "Edit & archive own activities" },
  { key: PERMISSIONS.VERIFICATION_SUBMIT, label: "Complete checks & submit for review" },
  { key: PERMISSIONS.ACTIVITY_REVIEW, label: "Review others' submitted activities" },
  { key: PERMISSIONS.MEMBER_MANAGE, label: "Manage team members & roles" },
  { key: PERMISSIONS.REPORT_READ, label: "View analytics & metrics" }
]);

export const AI_TOOLS = Object.freeze([
  "Code0",
  "ChatGPT",
  "GitHub Copilot",
  "Claude",
  "Gemini",
  "Cursor",
  "Other"
]);

export const ACTIVITY_CATEGORIES = Object.freeze([
  { value: "documentation", label: "Documentation", baseRisk: "low" },
  { value: "ui_styling", label: "UI styling", baseRisk: "low" },
  { value: "frontend", label: "Frontend", baseRisk: "medium" },
  { value: "refactoring", label: "Refactoring", baseRisk: "medium" },
  { value: "testing", label: "Testing", baseRisk: "medium" },
  { value: "backend", label: "Backend", baseRisk: "high" },
  { value: "api", label: "API", baseRisk: "high" },
  { value: "database", label: "Database", baseRisk: "high" },
  { value: "authentication", label: "Authentication", baseRisk: "critical" },
  { value: "security", label: "Security", baseRisk: "critical" },
  { value: "infrastructure", label: "Infrastructure", baseRisk: "critical" },
  { value: "other", label: "Other", baseRisk: "high" }
]);

export const RISK_INDICATOR_OPTIONS = Object.freeze([
  {
    key: "handlesSensitiveData",
    label: "Handles sensitive data",
    risk: "critical",
    description:
      "Touches PII, credentials, tokens, financial records, or confidential user data requiring strict protection."
  },
  {
    key: "modifiesAccessControl",
    label: "Modifies access control",
    risk: "critical",
    description:
      "Changes authentication, authorization, role checks, or tenant/team isolation boundaries."
  },
  {
    key: "affectsProduction",
    label: "Affects production",
    risk: "critical",
    description:
      "Impacts live deployments, runtime configuration, CI/CD pipelines, or production traffic."
  },
  {
    key: "modifiesDatabaseSchema",
    label: "Modifies database schema",
    risk: "high",
    description:
      "Changes data models, indexes, validation constraints, or persistence structures."
  },
  {
    key: "changesBusinessLogic",
    label: "Changes business logic",
    risk: "high",
    description:
      "Alters core domain rules, calculations, workflow state transitions, or policy enforcement."
  },
  {
    key: "introducesDependency",
    label: "Introduces dependency",
    risk: "high",
    description:
      "Adds or upgrades third-party libraries that introduce supply-chain, security, or compatibility risk."
  }
]);

export const RISK_LEVELS = Object.freeze([
  "low",
  "medium",
  "high",
  "critical"
]);

export const RISK_COLORS = Object.freeze({
  low: "#22c55e",
  medium: "#60a5fa",
  high: "#f59e0b",
  critical: "#ef4444"
});

export const ACTIVITY_STATUS = Object.freeze({
  DRAFT: "draft",
  IN_VERIFICATION: "in_verification",
  PENDING_REVIEW: "pending_review",
  COMPLETED: "completed"
});

export const ACTIVITY_STATUS_OPTIONS = Object.freeze([
  { value: "draft", label: "Draft" },
  { value: "in_verification", label: "In verification" },
  { value: "pending_review", label: "Pending review" },
  { value: "completed", label: "Completed" }
]);

export const STATUS_COLORS = Object.freeze({
  draft: "#94a3b8",
  in_verification: "#60a5fa",
  pending_review: "#f59e0b",
  completed: "#22c55e"
});

export const ACTIVITY_OUTCOME = Object.freeze({
  PENDING: "pending",
  ACCEPTED: "accepted",
  MODIFIED_ACCEPTED: "modified_accepted",
  REJECTED: "rejected"
});

export const ACTIVITY_OUTCOME_OPTIONS = Object.freeze([
  { value: "pending", label: "Pending" },
  { value: "accepted", label: "Accepted" },
  { value: "modified_accepted", label: "Modified & accepted" },
  { value: "rejected", label: "Rejected" }
]);

export const REVIEW_DECISION_OPTIONS = Object.freeze([
  {
    value: "accepted",
    label: "Accepted",
    description: "AI-assisted changes meet all verification criteria and approval gates."
  },
  {
    value: "modified_accepted",
    label: "Modified and accepted",
    description: "Accepted after documented manual modifications by the developer."
  },
  {
    value: "rejected",
    label: "Rejected",
    description: "Changes do not meet verification or quality standards."
  }
]);

export const AUDIT_ACTION_META = Object.freeze({
  "activity.created": {
    label: "Activity created",
    description: "Recorded AI-assisted development activity and generated server risk policy."
  },
  "activity.updated": {
    label: "Activity updated",
    description: "Updated activity details; risk policy recalculated and verification reset."
  },
  "activity.archived": {
    label: "Activity archived",
    description: "Archived the activity from active project listings."
  },
  "verification.check_updated": {
    label: "Verification check updated",
    description: "Updated completion status or supporting evidence on a checklist item."
  },
  "verification.submitted": {
    label: "Submitted for review",
    description: "Submitted the activity for independent human review."
  },
  "review.completed": {
    label: "Review completed",
    description: "Independent review decision recorded."
  },
  "github.commit_linked": {
    label: "GitHub commit linked",
    description: "Associated a verified public GitHub commit snapshot with this activity."
  },
  "ai.recommendation_generated": {
    label: "AI recommendations generated",
    description: "Generated advisory verification recommendations using Gemini."
  }
});

export const ACTIVITY_LIST_LIMIT = 100;
export const AUDIT_LIST_LIMIT = 100;

export const WORKSPACE_STORAGE_KEYS = Object.freeze({
  TEAM_ID: "verifylog:selectedTeamId",
  PROJECT_ID: "verifylog:selectedProjectId"
});
