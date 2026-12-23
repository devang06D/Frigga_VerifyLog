export const ACTIVITY_STATUS = Object.freeze({
  DRAFT: "draft",
  IN_VERIFICATION: "in_verification",
  PENDING_REVIEW: "pending_review",
  COMPLETED: "completed"
});

export const ACTIVITY_OUTCOME = Object.freeze({
  PENDING: "pending",
  ACCEPTED: "accepted",
  MODIFIED_ACCEPTED: "modified_accepted",
  REJECTED: "rejected"
});

export const AI_TOOLS = Object.freeze([
  "Code0",
  "ChatGPT",
  "GitHub Copilot",
  "Claude",
  "Gemini",
  "Cursor",
  "Other"
]);