import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  computeDashboardMetrics,
  isScopePotentiallyCapped
} from "../src/utils/analytics.js";
import { getVerificationSummary } from "../src/utils/verification.js";
import {
  getEntityId,
  canEditActivity,
  canArchiveActivity,
  canReviewActivity,
  isValidGithubUrl,
  getSafeExternalUrl
} from "../src/utils/format.js";
import { getApiError } from "../src/utils/apiError.js";

describe("analytics utilities", () => {
  it("handles empty activity list accurately", () => {
    const metrics = computeDashboardMetrics([], 2);
    assert.equal(metrics.totalActivities, 0);
    assert.equal(metrics.averageCoverage, 0);
    assert.equal(metrics.projectCount, 2);
    assert.equal(metrics.highAndCriticalRisk, 0);
    assert.equal(metrics.recentActivities.length, 0);
    assert.equal(metrics.toolUsage.length, 0);
    assert.equal(metrics.coverageTrend.length, 0);
  });

  it("computes metrics, risk, status, tool usage, and coverage trend", () => {
    const sample = [
      {
        _id: "1",
        title: "Auth middleware",
        aiTool: "Claude",
        status: "completed",
        outcome: "accepted",
        coverage: 100,
        riskAssessment: { riskLevel: "critical" },
        createdAt: "2026-12-01T10:00:00.000Z"
      },
      {
        _id: "2",
        title: "Custom helper",
        aiTool: "Other",
        customToolName: "LocalLLM",
        status: "pending_review",
        outcome: "pending",
        coverage: 80,
        riskAssessment: { riskLevel: "high" },
        createdAt: "2026-12-01T15:00:00.000Z"
      },
      {
        _id: "3",
        title: "UI tweak",
        aiTool: "Claude",
        status: "in_verification",
        outcome: "pending",
        coverage: 30,
        riskAssessment: { riskLevel: "low" },
        createdAt: "2026-12-02T09:00:00.000Z"
      },
      {
        _id: "4",
        title: "Rejected draft",
        aiTool: "Cursor",
        status: "completed",
        outcome: "rejected",
        coverage: 60,
        riskAssessment: { riskLevel: "medium" },
        createdAt: "2026-12-02T12:00:00.000Z"
      }
    ];

    const metrics = computeDashboardMetrics(sample, 3);
    assert.equal(metrics.totalActivities, 4);
    assert.equal(metrics.completed, 2);
    assert.equal(metrics.accepted, 1);
    assert.equal(metrics.rejected, 1);
    assert.equal(metrics.pendingReview, 1);
    assert.equal(metrics.inVerification, 1);
    assert.equal(metrics.highAndCriticalRisk, 2);
    assert.equal(metrics.averageCoverage, 67.5);
    assert.equal(metrics.toolUsage[0].name, "Claude");
    assert.equal(metrics.toolUsage[0].count, 2);
    assert.ok(metrics.toolUsage.some(item => item.name === "LocalLLM"));
    assert.equal(metrics.coverageTrend.length, 2);
    assert.equal(metrics.coverageTrend[0].averageCoverage, 90);
    assert.equal(metrics.coverageTrend[1].averageCoverage, 45);
  });

  it("detects when API pagination limit cap may be reached", () => {
    assert.equal(isScopePotentiallyCapped([10, 99]), false);
    assert.equal(isScopePotentiallyCapped([10, 100]), true);
  });
});

describe("verification submission readiness", () => {
  const baseChecklist = () => [
    {
      checkId: "independent_review",
      label: "Independent review",
      weight: 20,
      required: true,
      evidenceRequired: true,
      completed: false,
      evidence: "",
      completedBy: null,
      completedAt: null
    },
    {
      checkId: "manual_testing",
      label: "Manual testing",
      weight: 30,
      required: true,
      evidenceRequired: true,
      completed: true,
      evidence: "Manually tested happy and error paths",
      completedBy: "u1",
      completedAt: "2026-12-10T10:00:00.000Z"
    },
    {
      checkId: "supporting_evidence",
      label: "Supporting evidence",
      weight: 50,
      required: true,
      evidenceRequired: true,
      completed: false,
      evidence: "",
      completedBy: null,
      completedAt: null
    }
  ];

  it("blocks submission when mandatory non-review checks are incomplete", () => {
    const summary = getVerificationSummary({
      minimumCoverage: 75,
      checklist: baseChecklist()
    });
    assert.equal(summary.submissionEligible, false);
    assert.equal(summary.projectedCoverage, 50);
    assert.ok(summary.submissionBlockers.length >= 1);
  });

  it("allows submission when only independent_review remains incomplete", () => {
    const checklist = baseChecklist();
    checklist[2] = {
      ...checklist[2],
      completed: true,
      evidence: "Synthetic test output attached",
      completedBy: "u1",
      completedAt: "2026-12-10T11:00:00.000Z"
    };

    const summary = getVerificationSummary({
      minimumCoverage: 75,
      checklist
    });
    assert.equal(summary.submissionEligible, true);
    assert.equal(summary.projectedCoverage, 100);
    assert.equal(summary.independentReviewCompleted, false);
    assert.equal(summary.submissionBlockers.length, 0);
  });
});

describe("role and permission helpers", () => {
  const creator = { id: "user-1", name: "Dev A" };
  const reviewer = { id: "user-2", name: "Reviewer B" };

  it("extracts id from string or populated objects", () => {
    assert.equal(getEntityId("abc"), "abc");
    assert.equal(getEntityId({ _id: "123" }), "123");
    assert.equal(getEntityId({ id: "456" }), "456");
  });

  it("enforces creator and role rules for editing, archiving, and reviewing", () => {
    const draft = {
      createdBy: { _id: "user-1" },
      status: "draft",
      archived: false
    };
    const pending = {
      createdBy: { _id: "user-1" },
      status: "pending_review",
      archived: false
    };

    assert.equal(canEditActivity(draft, creator, "developer"), true);
    assert.equal(canEditActivity(draft, reviewer, "developer"), false);
    assert.equal(canEditActivity(pending, creator, "developer"), false);

    assert.equal(canArchiveActivity(draft, creator, "developer"), true);
    assert.equal(canArchiveActivity(pending, creator, "developer"), false);

    // Self-review always blocked
    assert.equal(canReviewActivity(pending, creator, "owner"), false);
    assert.equal(canReviewActivity(pending, reviewer, "developer"), false);
    assert.equal(canReviewActivity(pending, reviewer, "reviewer"), true);
    assert.equal(canReviewActivity(pending, reviewer, "owner"), true);
  });

  it("validates GitHub URLs and rejects unsafe URL schemes", () => {
    assert.equal(isValidGithubUrl(""), true);
    assert.equal(isValidGithubUrl("https://github.com/org/repo"), true);
    assert.equal(isValidGithubUrl("http://evil.com/org/repo"), false);
    assert.equal(getSafeExternalUrl("javascript:alert(1)"), null);
    assert.equal(getSafeExternalUrl("https://github.com/org/repo"), "https://github.com/org/repo");
  });
});

describe("apiError helper", () => {
  it("formats validation errors and status messages", () => {
    assert.equal(
      getApiError({
        response: {
          data: {
            errors: [
              { field: "title", message: "Too short" },
              { message: "Invalid input" }
            ]
          }
        }
      }),
      "title: Too short, Invalid input"
    );

    assert.equal(
      getApiError({ response: { status: 429 } }),
      "Too many requests. Please wait a moment and try again."
    );

    assert.equal(
      getApiError({ code: "ECONNABORTED" }),
      "Request timed out. Please try again."
    );
  });
});
