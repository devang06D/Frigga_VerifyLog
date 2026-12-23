import {
  escapeMarkdownInline,
  toSafeBlockquote,
  formatUtcTimestamp,
  formatPercent,
  buildSafeFilename,
  sanitizeExternalLink
} from "../utils/markdown.js";
import {
  buildOverviewPipeline,
  normalizeOverviewFacet,
  computeEngineeringInsights
} from "./analytics.service.js";
import Activity from "../models/Activity.js";
import AuditLog from "../models/AuditLog.js";
import { MAX_AI_USAGE_ACTIVITIES } from "../validators/report.validator.js";

export const MAX_PROJECT_REPORT_ACTIVITIES = 100;
export const MAX_REPORT_BYTES = 512 * 1024;

function enforceReportSizeLimit(markdown) {
  const bytes = Buffer.byteLength(markdown, "utf8");
  if (bytes <= MAX_REPORT_BYTES) {
    return markdown;
  }

  const truncationNotice =
    "\n\n---\n\n> **Report truncated:** Output exceeded the 512 KB safety limit.\n";
  const maxContentBytes = MAX_REPORT_BYTES - Buffer.byteLength(truncationNotice, "utf8");
  return Buffer.from(markdown, "utf8").subarray(0, maxContentBytes).toString("utf8") + truncationNotice;
}

const formatToolLabel = (activity) => {
  if (activity?.aiTool === "Other" && activity?.customToolName) {
    return `Other (${activity.customToolName})`;
  }
  return activity?.aiTool || "Unknown";
};

const formatDisplayName = (entity, fallback = "Unknown") => {
  if (!entity) return fallback;
  if (typeof entity === "string") return fallback;
  return entity.name || fallback;
};

/**
 * Generates a portable Markdown report for a single AI-assisted activity.
 */
export function buildActivityReportMarkdown({
  team,
  project,
  activity,
  auditLogs = [],
  generatedAt = new Date()
}) {
  const lines = [];
  const isCompleted = activity.status === "completed";
  const risk = activity.riskAssessment || {};
  const verification = activity.verification || {};
  const checklist = Array.isArray(verification.checklist) ? verification.checklist : [];
  const filesTouched = Array.isArray(activity.filesTouched) ? activity.filesTouched : [];
  const commit = activity.githubCommit;
  const repoLink = sanitizeExternalLink(project?.repositoryUrl);
  const commitLink = sanitizeExternalLink(commit?.url);

  lines.push(`# VerifyLog Activity Report: ${escapeMarkdownInline(activity.title, 150)}`);
  lines.push("");
  lines.push(`> **Generated:** ${formatUtcTimestamp(generatedAt)}  `);
  lines.push(`> **Status:** ${escapeMarkdownInline(String(activity.status || "").replaceAll("_", " "))} | **Outcome:** ${escapeMarkdownInline(String(activity.outcome || "").replaceAll("_", " "))}  `);
  lines.push(`> **Important:** Verification coverage measures completion of weighted requirements, **not** AI correctness or security guarantees. Recorded user-supplied evidence is not independently validated unless confirmed by a separate human reviewer.`);
  lines.push("");

  if (!isCompleted) {
    lines.push(`> **Pending Verification Notice:** This activity is **not** completed or approved. Pending checks and independent human review remain required before final acceptance.`);
    lines.push("");
  }

  lines.push("## 1. Metadata");
  lines.push("");
  lines.push("| Field | Value |");
  lines.push("| --- | --- |");
  lines.push(`| Team | ${escapeMarkdownInline(team?.name || "—")} |`);
  lines.push(`| Project | ${escapeMarkdownInline(project?.name || "—")} |`);
  if (repoLink) {
    lines.push(`| Repository | ${escapeMarkdownInline(repoLink, 300)} |`);
  }
  lines.push(`| Activity Creator | ${escapeMarkdownInline(formatDisplayName(activity.createdBy))} |`);
  lines.push(`| AI Tool | ${escapeMarkdownInline(formatToolLabel(activity))} |`);
  lines.push(`| Category | ${escapeMarkdownInline(String(activity.category || "").replaceAll("_", " "))} |`);
  lines.push(`| Created At | ${formatUtcTimestamp(activity.createdAt)} |`);
  lines.push(`| Submitted At | ${activity.submittedAt ? formatUtcTimestamp(activity.submittedAt) : "Not submitted"} |`);
  lines.push(`| Completed At | ${activity.completedAt ? formatUtcTimestamp(activity.completedAt) : "Pending"} |`);
  lines.push(`| Archived | ${activity.archived ? "Yes (read-only)" : "No"} |`);
  lines.push("");

  lines.push("## 2. Prompt, AI Contribution & Manual Changes");
  lines.push("");
  lines.push("### Prompt Summary");
  lines.push(toSafeBlockquote(activity.promptSummary, 2500));
  lines.push("");
  lines.push("### AI-Generated Contribution");
  lines.push(toSafeBlockquote(activity.aiContribution, 3000));
  lines.push("");
  lines.push("### Manual Modifications");
  lines.push(toSafeBlockquote(activity.manualChanges, 3000));
  lines.push("");

  lines.push("## 3. Files Touched");
  lines.push("");
  if (filesTouched.length === 0) {
    lines.push("*(No files recorded)*");
  } else {
    for (const file of filesTouched.slice(0, 100)) {
      lines.push(`- \`${escapeMarkdownInline(file, 300)}\``);
    }
  }
  lines.push("");

  if (commit?.sha) {
    lines.push("## 4. GitHub Commit Reference (Snapshot)");
    lines.push("");
    lines.push(`- **Repository:** ${escapeMarkdownInline(commit.repositoryFullName)}`);
    lines.push(`- **Commit SHA:** \`${escapeMarkdownInline(commit.sha, 40)}\``);
    if (commitLink) {
      lines.push(`- **Commit URL:** ${escapeMarkdownInline(commitLink, 300)}`);
    }
    lines.push(`- **Author:** ${escapeMarkdownInline(commit.authorName || "Unknown")}`);
    lines.push(`- **Committed At:** ${formatUtcTimestamp(commit.committedAt)}`);
    lines.push(`- **Linked At:** ${formatUtcTimestamp(commit.linkedAt)}`);
    lines.push(`- **Message:** ${escapeMarkdownInline(commit.message, 400)}`);
    if (Array.isArray(commit.changedFiles) && commit.changedFiles.length > 0) {
      lines.push(`- **Changed Files (${commit.changedFiles.length}):**`);
      for (const file of commit.changedFiles.slice(0, 50)) {
        lines.push(`  - \`${escapeMarkdownInline(file.filename, 300)}\` (${escapeMarkdownInline(file.status)}, +${file.additions}/-${file.deletions})`);
      }
    }
    lines.push("");
  }

  lines.push("## 5. Risk Assessment");
  lines.push("");
  lines.push(`- **Base Risk:** ${escapeMarkdownInline(risk.baseRisk || "—")}`);
  lines.push(`- **Final Risk:** ${escapeMarkdownInline(risk.riskLevel || "—")} (Score: ${risk.riskScore ?? "—"}/4)`);
  lines.push(`- **Escalated:** ${risk.escalated ? "Yes" : "No"}`);
  lines.push(`- **Policy Version:** ${escapeMarkdownInline(risk.policyVersion || verification.policyVersion || "—")}`);
  lines.push("");
  if (Array.isArray(risk.reasons) && risk.reasons.length > 0) {
    lines.push("### Classification Reasons");
    for (const reason of risk.reasons) {
      lines.push(`- [${escapeMarkdownInline(reason.source)} / ${escapeMarkdownInline(reason.risk)}] ${escapeMarkdownInline(reason.message, 300)}`);
    }
    lines.push("");
  }

  lines.push("## 6. Verification Checklist & Coverage");
  lines.push("");
  lines.push(`- **Current Weighted Coverage:** ${formatPercent(activity.coverage)}`);
  lines.push(`- **Minimum Required Coverage:** ${formatPercent(verification.minimumCoverage)}`);
  lines.push("");
  lines.push("| Check | Requirement | Weight | Status | Completed At | Evidence (User-Supplied) |");
  lines.push("| --- | --- | --- | --- | --- | --- |");
  for (const check of checklist) {
    const reqLabel = check.required ? "Mandatory" : "Optional";
    const statusLabel = check.completed ? "Completed" : "Pending";
    const completedAt = check.completedAt ? formatUtcTimestamp(check.completedAt) : "—";
    const evidenceText = check.evidence ? escapeMarkdownInline(check.evidence, 220) : "—";
    lines.push(
      `| ${escapeMarkdownInline(check.label || check.checkId)} | ${reqLabel} | ${check.weight}% | ${statusLabel} | ${completedAt} | ${evidenceText} |`
    );
  }
  lines.push("");

  lines.push("## 7. Independent Review Decision");
  lines.push("");
  if (isCompleted && activity.review?.reviewedAt) {
    lines.push(`- **Outcome:** ${escapeMarkdownInline(String(activity.outcome || "").replaceAll("_", " "))}`);
    lines.push(`- **Reviewer:** ${escapeMarkdownInline(formatDisplayName(activity.review?.reviewer, "Independent reviewer"))}`);
    lines.push(`- **Reviewed At:** ${formatUtcTimestamp(activity.review.reviewedAt)}`);
    lines.push("");
    lines.push("### Reviewer Comments");
    lines.push(toSafeBlockquote(activity.review.comments, 3000));
  } else {
    lines.push("*(Independent human review is pending or not yet completed.)*");
  }
  lines.push("");

  lines.push("## 8. Audit Event Summary");
  lines.push("");
  if (auditLogs.length === 0) {
    lines.push("*(No audit events available)*");
  } else {
    lines.push("| Timestamp (UTC) | Action | Actor | Role |");
    lines.push("| --- | --- | --- | --- |");
    for (const log of auditLogs.slice(0, 50)) {
      lines.push(
        `| ${formatUtcTimestamp(log.createdAt)} | ${escapeMarkdownInline(log.action)} | ${escapeMarkdownInline(formatDisplayName(log.actor))} | ${escapeMarkdownInline(log.actorRole || "—")} |`
      );
    }
  }
  lines.push("");

  lines.push("## 9. Limitations");
  lines.push("");
  lines.push("- This report reflects stored VerifyLog records at the time of generation.");
  lines.push("- Evidence text is supplied by users and should be independently confirmed against original artifacts (test logs, commits, PRs).");
  lines.push("- Coverage represents requirement completion, not code correctness or guaranteed security.");

  return {
    filename: buildSafeFilename("activity-report", activity.title),
    content: enforceReportSizeLimit(lines.join("\n"))
  };
}

/**
 * Generates a portable Markdown report for a project.
 */
export async function generateProjectReport({
  team,
  project,
  filters = {},
  generatedAt = new Date()
}) {
  const match = {
    team: team._id,
    project: project._id,
    ...(filters.includeArchived ? {} : { archived: false })
  };

  if (filters.startDate || filters.endDate) {
    match.createdAt = {};
    if (filters.startDate) match.createdAt.$gte = new Date(filters.startDate);
    if (filters.endDate) match.createdAt.$lte = new Date(filters.endDate);
  }

  const [facetDoc] = await Activity.aggregate(buildOverviewPipeline(match));
  const metrics = normalizeOverviewFacet(facetDoc || {});

  const activities = await Activity.find(match)
    .sort({ createdAt: -1 })
    .limit(MAX_PROJECT_REPORT_ACTIVITIES)
    .populate("createdBy", "name")
    .populate("review.reviewer", "name")
    .lean();

  const auditLogs = await AuditLog.find({ team: team._id, project: project._id })
    .sort({ createdAt: -1 })
    .limit(30)
    .populate("actor", "name")
    .lean();

  const projectNameMap = new Map([[project._id.toString(), project.name]]);
  const insights = computeEngineeringInsights(activities, projectNameMap);

  const lines = [];
  const repoLink = sanitizeExternalLink(project.repositoryUrl);

  lines.push(`# VerifyLog Project Verification Report: ${escapeMarkdownInline(project.name, 120)}`);
  lines.push("");
  lines.push(`> **Generated:** ${formatUtcTimestamp(generatedAt)}  `);
  lines.push(`> **Team:** ${escapeMarkdownInline(team.name)} | **Project Status:** ${escapeMarkdownInline(project.status)}  `);
  lines.push(`> **Reporting Period:** ${filters.startDateRaw || "All time"} to ${filters.endDateRaw || "Present"} (UTC) | **Includes Archived:** ${filters.includeArchived ? "Yes" : "No"}`);
  lines.push("");

  lines.push("## 1. Project Metadata");
  lines.push("");
  lines.push(`- **Description:** ${escapeMarkdownInline(project.description || "None provided", 500)}`);
  lines.push(`- **Repository URL:** ${repoLink ? escapeMarkdownInline(repoLink, 300) : "Not configured"}`);
  lines.push(`- **Total Matching Activities:** ${metrics.totalActivities}${metrics.totalActivities > MAX_PROJECT_REPORT_ACTIVITIES ? ` (detailed list capped at latest ${MAX_PROJECT_REPORT_ACTIVITIES})` : ""}`);
  lines.push("");

  lines.push("## 2. Summary Metrics");
  lines.push("");
  lines.push("| Metric | Value |");
  lines.push("| --- | --- |");
  lines.push(`| Total Activities | ${metrics.totalActivities} |`);
  lines.push(`| Completed Activities | ${metrics.completed} |`);
  lines.push(`| Draft / In Verification / Pending Review | ${metrics.draft} / ${metrics.inVerification} / ${metrics.pendingReview} |`);
  lines.push(`| Accepted / Modified & Accepted / Rejected | ${metrics.accepted} / ${metrics.modifiedAccepted} / ${metrics.rejected} |`);
  lines.push(`| Average Verification Coverage | ${formatPercent(metrics.averageCoverage)} |`);
  lines.push(`| Verification Completion Rate | ${formatPercent(metrics.verificationCompletionRate)} |`);
  lines.push(`| Acceptance Rate (of reviewed completed) | ${formatPercent(metrics.acceptanceRate)} (n=${metrics.reviewedCompletedCount}) |`);
  lines.push(`| Modification Rate (of reviewed completed) | ${formatPercent(metrics.modificationRate)} (n=${metrics.reviewedCompletedCount}) |`);
  lines.push(`| Rejection Rate (of reviewed completed) | ${formatPercent(metrics.rejectionRate)} (n=${metrics.reviewedCompletedCount}) |`);
  lines.push(`| Avg. Review Turnaround | ${metrics.averageReviewTurnaroundHours !== null ? `${metrics.averageReviewTurnaroundHours} h (n=${metrics.reviewTurnaroundSampleSize})` : "N/A"} |`);
  lines.push(`| Critical Risk Awaiting Review | ${metrics.criticalRiskAwaitingReview} |`);
  lines.push(`| High Risk Awaiting Verification | ${metrics.highRiskAwaitingVerification} |`);
  lines.push("");
  lines.push("> *Verification coverage measures completion of weighted verification requirements — not AI correctness or software quality.*");
  lines.push("");

  lines.push("## 3. Risk, Status & Outcome Distributions");
  lines.push("");
  lines.push(`- **Risk:** ${metrics.riskDistribution.map(item => `${item.key}: ${item.value}`).join(" | ")}`);
  lines.push(`- **Status:** ${metrics.statusDistribution.map(item => `${item.key.replaceAll("_", " ")}: ${item.count}`).join(" | ")}`);
  lines.push(`- **Outcome:** ${metrics.outcomeDistribution.map(item => `${item.key.replaceAll("_", " ")}: ${item.count}`).join(" | ")}`);
  lines.push("");

  lines.push("## 4. Outstanding Verification Requirements & Bottlenecks");
  lines.push("");
  lines.push(`- **Activities missing required evidence (not completed):** ${insights.missingEvidence.count}`);
  if (insights.mostIncompleteChecks.length > 0) {
    lines.push("- **Most frequently incomplete checks:**");
    for (const check of insights.mostIncompleteChecks.slice(0, 6)) {
      lines.push(`  - ${escapeMarkdownInline(check.label)}: ${check.incompleteCount}/${check.totalApplicable} incomplete (${formatPercent(check.incompleteRate)})`);
    }
  } else {
    lines.push("*(No checklist items recorded)*");
  }
  lines.push("");

  lines.push("## 5. Activity Summaries");
  lines.push("");
  if (activities.length === 0) {
    lines.push("*(No matching activities found in this reporting scope)*");
  } else {
    lines.push("| Title | AI Tool | Risk | Coverage | Status | Outcome | Creator | Created |");
    lines.push("| --- | --- | --- | --- | --- | --- | --- | --- |");
    for (const activity of activities) {
      lines.push(
        `| ${escapeMarkdownInline(activity.title, 80)} | ${escapeMarkdownInline(formatToolLabel(activity), 40)} | ${escapeMarkdownInline(activity.riskAssessment?.riskLevel || "—")} | ${formatPercent(activity.coverage)} | ${escapeMarkdownInline(String(activity.status).replaceAll("_", " "))} | ${escapeMarkdownInline(String(activity.outcome).replaceAll("_", " "))} | ${escapeMarkdownInline(formatDisplayName(activity.createdBy), 40)} | ${formatUtcTimestamp(activity.createdAt).slice(0, 10)} |`
      );
    }
  }
  lines.push("");

  lines.push("## 6. Recent Audit History");
  lines.push("");
  if (auditLogs.length === 0) {
    lines.push("*(No recent audit records)*");
  } else {
    lines.push("| Timestamp (UTC) | Action | Actor | Role |");
    lines.push("| --- | --- | --- | --- |");
    for (const log of auditLogs) {
      lines.push(
        `| ${formatUtcTimestamp(log.createdAt)} | ${escapeMarkdownInline(log.action)} | ${escapeMarkdownInline(formatDisplayName(log.actor))} | ${escapeMarkdownInline(log.actorRole || "—")} |`
      );
    }
  }
  lines.push("");

  lines.push("## 7. Reporting Limitations");
  lines.push("");
  lines.push(`- Detailed activity list is bounded to the latest ${MAX_PROJECT_REPORT_ACTIVITIES} matching records.`);
  lines.push("- Review turnaround requires both submission (`submittedAt`) and completion (`completedAt`) timestamps.");
  lines.push("- Small sample sizes do not support causal comparisons across AI tools or categories.");

  return {
    filename: buildSafeFilename("project-report", project.name),
    content: enforceReportSizeLimit(lines.join("\n"))
  };
}

/**
 * Generates an internship/assessment-ready AI Usage Disclosure Markdown report.
 * Never relabels non-Code0 tools as Code0 and never fabricates reviews.
 */
export function buildAiUsageReportMarkdown({
  team,
  activities = [],
  title = "AI Usage Disclosure Report",
  notes = "",
  generatedAt = new Date()
}) {
  const lines = [];
  const bounded = activities.slice(0, MAX_AI_USAGE_ACTIVITIES);

  lines.push(`# ${escapeMarkdownInline(title, 120)}`);
  lines.push("");
  lines.push(`> **Team:** ${escapeMarkdownInline(team?.name || "—")}  `);
  lines.push(`> **Generated:** ${formatUtcTimestamp(generatedAt)}  `);
  lines.push(`> **Activities Included:** ${bounded.length}`);
  lines.push("");
  lines.push("> **Disclosure Notice:** This report records the actual AI tools stored in VerifyLog for each selected activity. Tools such as ChatGPT, Claude, Gemini, Cursor, GitHub Copilot, or Antigravity are **never** relabeled as Code0. Including an activity here does not certify that external internship tooling requirements have been met.");
  lines.push("");

  if (notes?.trim()) {
    lines.push("## Author Notes");
    lines.push(toSafeBlockquote(notes, 2000));
    lines.push("");
  }

  // Tool summary table (accurate actual counts)
  const toolCounts = new Map();
  for (const activity of bounded) {
    const label = formatToolLabel(activity);
    toolCounts.set(label, (toolCounts.get(label) || 0) + 1);
  }

  lines.push("## AI Tools Recorded");
  lines.push("");
  lines.push("| AI Tool Actually Used | Activities |");
  lines.push("| --- | --- |");
  for (const [tool, count] of Array.from(toolCounts.entries()).sort((a, b) => b[1] - a[1])) {
    lines.push(`| ${escapeMarkdownInline(tool, 80)} | ${count} |`);
  }
  lines.push("");

  lines.push("## Activity Disclosures");
  lines.push("");

  bounded.forEach((activity, index) => {
    const checklist = Array.isArray(activity.verification?.checklist)
      ? activity.verification.checklist
      : [];
    const completedChecks = checklist.filter(c => c.completed);
    const pendingMandatory = checklist.filter(c => c.required && !c.completed);
    const hasReview = activity.status === "completed" && activity.review?.reviewedAt;

    lines.push(`### ${index + 1}. ${escapeMarkdownInline(activity.title, 150)}`);
    lines.push("");
    lines.push(`- **Project:** ${escapeMarkdownInline(formatDisplayName(activity.project, "—"))}`);
    lines.push(`- **AI Tool Actually Used:** ${escapeMarkdownInline(formatToolLabel(activity))}`);
    lines.push(`- **Category / Risk:** ${escapeMarkdownInline(String(activity.category || "").replaceAll("_", " "))} / ${escapeMarkdownInline(activity.riskAssessment?.riskLevel || "—")}`);
    lines.push(`- **Recorded Status / Coverage:** ${escapeMarkdownInline(String(activity.status || "").replaceAll("_", " "))} (${formatPercent(activity.coverage)})`);
    if (activity.githubCommit?.sha) {
      lines.push(`- **Linked Commit:** \`${escapeMarkdownInline(activity.githubCommit.sha.slice(0, 12))}\` (${escapeMarkdownInline(activity.githubCommit.repositoryFullName)})`);
    }
    lines.push("");

    lines.push("**Purpose of AI Assistance (Prompt Summary):**");
    lines.push(toSafeBlockquote(activity.promptSummary, 1500));
    lines.push("");

    lines.push("**AI-Generated Contribution:**");
    lines.push(toSafeBlockquote(activity.aiContribution, 2000));
    lines.push("");

    lines.push("**Manual Corrections:**");
    lines.push(toSafeBlockquote(activity.manualChanges, 2000));
    lines.push("");

    lines.push("**Supporting Evidence Recorded (User-Supplied):**");
    const withEvidence = completedChecks.filter(c => c.evidence?.trim());
    if (withEvidence.length === 0) {
      lines.push("- *(No supporting evidence recorded)*");
    } else {
      for (const check of withEvidence) {
        lines.push(`- **${escapeMarkdownInline(check.label || check.checkId)}:** ${escapeMarkdownInline(check.evidence, 300)}`);
      }
    }
    lines.push("");

    lines.push("**Independent Verification & Review Outcome:**");
    if (hasReview) {
      lines.push(`- **Outcome:** ${escapeMarkdownInline(String(activity.outcome || "").replaceAll("_", " "))}`);
      lines.push(`- **Reviewer:** ${escapeMarkdownInline(formatDisplayName(activity.review?.reviewer, "Independent reviewer"))} (${formatUtcTimestamp(activity.review.reviewedAt)})`);
      lines.push(`- **Review Comments:** ${escapeMarkdownInline(activity.review.comments, 400)}`);
    } else {
      lines.push("- **Independent Review:** Pending / Not yet completed.");
    }
    lines.push("");

    if (pendingMandatory.length > 0) {
      lines.push(
        `**Outstanding Mandatory Requirements:** ${pendingMandatory.map(c => escapeMarkdownInline(c.label || c.checkId)).join(", ")}`
      );
    } else {
      lines.push("**Outstanding Mandatory Requirements:** None recorded.");
    }
    lines.push("");
    lines.push("---");
    lines.push("");
  });

  lines.push("## Limitations");
  lines.push("");
  lines.push("- Entries reflect records created in VerifyLog; missing or pending reviews are stated explicitly and never fabricated.");
  lines.push("- User-supplied evidence notes are not automatically validated.");

  return {
    filename: buildSafeFilename("ai-usage-disclosure", team?.name || "team"),
    content: enforceReportSizeLimit(lines.join("\n"))
  };
}
