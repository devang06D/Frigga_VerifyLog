import crypto from "node:crypto";
import { buildSanitizedContext, GEMINI_PROMPT_VERSION } from "./gemini.service.js";

/**
 * Computes a deterministic SHA-256 fingerprint over the activity's
 * risk-relevant and descriptive fields (including linked GitHub commit SHA)
 * so stored recommendations can be marked stale when context changes.
 */
export function computeContextFingerprint(activity) {
  const context = buildSanitizedContext(activity);

  const canonical = JSON.stringify({
    promptVersion: GEMINI_PROMPT_VERSION,
    title: context.title,
    category: context.category,
    aiTool: context.aiTool,
    riskLevel: context.riskLevel,
    baseRisk: context.baseRisk,
    escalated: context.escalated,
    activeIndicators: [...context.activeIndicators].sort(),
    promptSummary: context.promptSummary,
    aiContribution: context.aiContribution,
    manualChanges: context.manualChanges,
    filesTouched: [...context.filesTouched].sort(),
    linkedCommitSha: context.linkedCommit?.sha || null
  });

  return crypto.createHash("sha256").update(canonical).digest("hex");
}

export function isRecommendationStale(recommendation, activity) {
  if (!recommendation) return false;
  const currentFingerprint = computeContextFingerprint(activity);
  return recommendation.contextFingerprint !== currentFingerprint;
}
