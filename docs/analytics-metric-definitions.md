# VerifyLog Analytics Metric Definitions

All metrics are computed strictly in **UTC** from authorized MongoDB `Activity` records scoped to the requesting user's `teamId` (and optional verified `projectId`). Archived records are **excluded by default** unless `includeArchived=true` is explicitly specified. Date range filters (`startDate`, `endDate`, max 366 days) apply to `createdAt`.

## Core Interpretation Rule

> **Verification coverage measures completion of weighted verification requirements.** It does **not** measure AI correctness, software accuracy, security guarantees, model intelligence, probability that code is safe, or developer productivity.

## Overview Metrics & Exact Formulas

| Metric | Definition / Formula | Denominator | Zero-Denominator Behavior |
| --- | --- | --- | --- |
| `totalActivities` | Count of matched activities | — | `0` |
| `draft` | Count where `status = "draft"` | — | `0` |
| `inVerification` | Count where `status = "in_verification"` | — | `0` |
| `pendingReview` | Count where `status = "pending_review"` | — | `0` |
| `completed` | Count where `status = "completed"` | — | `0` |
| `accepted` | Count where `outcome = "accepted"` | — | `0` |
| `modifiedAccepted` | Count where `outcome = "modified_accepted"` | — | `0` |
| `rejected` | Count where `outcome = "rejected"` | — | `0` |
| `pendingOutcome` | Count where `outcome = "pending"` | — | `0` |
| `reviewedCompletedCount` | Count where `status = "completed"` AND `outcome ∈ {accepted, modified_accepted, rejected}` | — | `0` |
| `averageCoverage` | `sum(coverage) / totalActivities` (rounded to 1 decimal) | `totalActivities` | `null` (`N/A`) |
| `verificationCompletionRate` | `(completed / totalActivities) * 100` | `totalActivities` | `null` (`N/A`) |
| `acceptanceRate` | `((accepted + modifiedAccepted) / reviewedCompletedCount) * 100` | `reviewedCompletedCount` | `null` (`N/A`) |
| `modificationRate` | `(modifiedAccepted / reviewedCompletedCount) * 100` | `reviewedCompletedCount` | `null` (`N/A`) |
| `rejectionRate` | `(rejected / reviewedCompletedCount) * 100` | `reviewedCompletedCount` | `null` (`N/A`) |
| `mandatoryChecksCompletion.rate` | `(completedMandatory / totalMandatory) * 100` across unwound checklist snapshots | `totalMandatory` | `null` (`N/A`) |
| `highRiskAwaitingVerification` | Count where `riskLevel = "high"` AND `status ∈ {draft, in_verification}` | — | `0` |
| `criticalRiskAwaitingReview` | Count where `riskLevel = "critical"` AND `status = "pending_review"` | — | `0` |
| `averageReviewTurnaroundHours` | Mean `(completedAt - submittedAt)` in hours for completed activities with non-null timestamps where `completedAt >= submittedAt` | `reviewTurnaroundSampleSize` | `null` (`N/A`) |

## Distributions
- **`riskDistribution`**: counts grouped by `riskAssessment.riskLevel` (`low`, `medium`, `high`, `critical`).
- **`statusDistribution`**: counts grouped by `status` (`draft`, `in_verification`, `pending_review`, `completed`).
- **`outcomeDistribution`**: counts grouped by `outcome` (`accepted`, `modified_accepted`, `rejected`, `pending`).
- **`aiToolDistribution`**: counts and outcome breakdown grouped by `aiTool` (uses `customToolName` when `aiTool === "Other"`).
- **`categoryDistribution`**: counts, outcome breakdown, and average coverage grouped by `category`.

## Time-Series Semantics
- **`created`**: count of activities grouped by `createdAt` (UTC day or Monday-start week).
- **`completed`**: count of completed activities grouped by `completedAt`.
- **`reviewsCompleted`**: count of completed reviews grouped by `review.reviewedAt` (falling back to `completedAt` if absent).
- **`averageCurrentCoverageByCreation`**: mean **current** stored coverage of activities grouped by `createdAt` — explicitly **not** a historical snapshot series.
- **`averageCompletedCoverage`**: mean stored coverage of completed activities grouped by `completedAt`.
- Missing periods within an explicit `[startDate, endDate]` window are gap-filled with `0` counts and `null` averages (never fabricated records).

## Engineering Insights Guardrails
- All comparative tool/category metrics include explicit sample sizes (`n`).
- No causal claims are asserted (e.g., never claims one AI tool is superior).
- Individual developer acceptance/coverage rankings are intentionally excluded.
