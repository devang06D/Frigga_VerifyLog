import { describe, it, expect } from "vitest";
import mongoose from "mongoose";
import { parseAnalyticsFilters } from "../src/validators/analytics.validator.js";
import {
  buildActivityMatchStage,
  buildOverviewPipeline,
  normalizeOverviewFacet,
  computeTrendsSeries,
  computeEngineeringInsights
} from "../src/services/analytics.service.js";

describe("Analytics filter validation", () => {
  it("accepts valid filters and sets UTC day boundaries", () => {
    const result = parseAnalyticsFilters({
      startDate: "2026-12-01",
      endDate: "2026-12-10",
      riskLevel: "high",
      includeArchived: "true",
      interval: "week"
    });

    expect(result.ok).toBe(true);
    expect(result.filters.includeArchived).toBe(true);
    expect(result.filters.interval).toBe("week");
    expect(result.filters.startDate.toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(result.filters.endDate.toISOString()).toBe("2026-12-10T23:59:59.999Z");
  });

  it("rejects reversed date ranges, invalid dates, oversized spans, and unknown operators", () => {
    expect(parseAnalyticsFilters({ startDate: "2026-12-10", endDate: "2026-12-01" }).ok).toBe(false);
    expect(parseAnalyticsFilters({ startDate: "2026-02-31" }).ok).toBe(false);
    expect(parseAnalyticsFilters({ startDate: "2024-01-01", endDate: "2026-01-01" }).ok).toBe(false);
    expect(parseAnalyticsFilters({ $where: "evil" }).ok).toBe(false);
    expect(parseAnalyticsFilters({ riskLevel: "extreme" }).ok).toBe(false);
  });
});

describe("MongoDB match stage and overview normalization", () => {
  it("always scopes $match to team and excludes archived records by default", () => {
    const teamId = new mongoose.Types.ObjectId();
    const match = buildActivityMatchStage(teamId, { riskLevel: "critical" });

    expect(match.team.toString()).toBe(teamId.toString());
    expect(match.archived).toBe(false);
    expect(match["riskAssessment.riskLevel"]).toBe("critical");

    const pipeline = buildOverviewPipeline(match);
    expect(pipeline[0].$match.team.toString()).toBe(teamId.toString());
    expect(pipeline[1].$facet).toBeDefined();
  });

  it("returns null rates cleanly for empty datasets (zero denominators)", () => {
    const metrics = normalizeOverviewFacet({});
    expect(metrics.totalActivities).toBe(0);
    expect(metrics.averageCoverage).toBeNull();
    expect(metrics.verificationCompletionRate).toBeNull();
    expect(metrics.acceptanceRate).toBeNull();
    expect(metrics.modificationRate).toBeNull();
    expect(metrics.rejectionRate).toBeNull();
    expect(metrics.averageReviewTurnaroundHours).toBeNull();
    expect(metrics.mandatoryChecksCompletion.rate).toBeNull();
  });

  it("computes accurate rates and review turnaround from facet output", () => {
    const metrics = normalizeOverviewFacet({
      summary: [{
        totalActivities: 10,
        coverageSum: 720,
        draft: 2,
        inVerification: 2,
        pendingReview: 2,
        completed: 4,
        accepted: 2,
        modifiedAccepted: 1,
        rejected: 1,
        pendingOutcome: 6,
        reviewedCompleted: 4,
        highRiskAwaitingVerification: 1,
        criticalRiskAwaitingReview: 1
      }],
      turnaround: [{ avgMs: 7200000, sampleSize: 4 }],
      byRisk: [
        { _id: "low", count: 2 },
        { _id: "medium", count: 3 },
        { _id: "high", count: 3 },
        { _id: "critical", count: 2 }
      ],
      byTool: [
        { _id: "Claude", count: 6, accepted: 2, modifiedAccepted: 1, rejected: 0, pending: 3 }
      ],
      byCategory: [
        { _id: "authentication", count: 2, accepted: 1, modifiedAccepted: 0, rejected: 1, coverageSum: 200 }
      ],
      mandatoryChecks: [{ totalMandatory: 20, completedMandatory: 15 }]
    });

    expect(metrics.averageCoverage).toBe(72);
    expect(metrics.verificationCompletionRate).toBe(40);
    expect(metrics.acceptanceRate).toBe(75);
    expect(metrics.modificationRate).toBe(25);
    expect(metrics.rejectionRate).toBe(25);
    expect(metrics.averageReviewTurnaroundHours).toBe(2);
    expect(metrics.mandatoryChecksCompletion.rate).toBe(75);
  });
});

describe("Time-series trends and engineering insights", () => {
  it("fills missing day periods without fabricating activity counts", () => {
    const activities = [
      {
        createdAt: "2026-12-01T10:00:00.000Z",
        completedAt: "2026-12-03T10:00:00.000Z",
        status: "completed",
        coverage: 100,
        riskAssessment: { riskLevel: "high" },
        review: { reviewedAt: "2026-12-03T10:00:00.000Z" }
      }
    ];

    const trends = computeTrendsSeries(activities, {
      interval: "day",
      startDate: "2026-12-01T00:00:00.000Z",
      endDate: "2026-12-03T23:59:59.999Z"
    });

    expect(trends.series).toHaveLength(3);
    expect(trends.series[0].created).toBe(1);
    expect(trends.series[0].averageCurrentCoverageByCreation).toBe(100);
    expect(trends.series[1].created).toBe(0);
    expect(trends.series[1].averageCurrentCoverageByCreation).toBeNull();
    expect(trends.series[2].completed).toBe(1);
    expect(trends.series[2].averageCompletedCoverage).toBe(100);
  });

  it("produces explainable insights with sample sizes and no developer ranking", () => {
    const projectId = new mongoose.Types.ObjectId();
    const activities = [
      {
        _id: new mongoose.Types.ObjectId(),
        project: projectId,
        title: "Auth endpoint",
        aiTool: "Claude",
        category: "authentication",
        status: "pending_review",
        outcome: "pending",
        coverage: 80,
        riskAssessment: { riskLevel: "critical" },
        submittedAt: "2026-12-01T10:00:00.000Z",
        verification: {
          checklist: [
            { checkId: "independent_review", label: "Independent review", required: true, evidenceRequired: true, completed: false, evidence: "" },
            { checkId: "security_review", label: "Security review", required: true, evidenceRequired: true, completed: true, evidence: "Checked RBAC" }
          ]
        }
      },
      {
        _id: new mongoose.Types.ObjectId(),
        project: projectId,
        title: "API validation",
        aiTool: "ChatGPT",
        category: "api",
        status: "completed",
        outcome: "modified_accepted",
        coverage: 100,
        riskAssessment: { riskLevel: "high" },
        submittedAt: "2026-12-01T08:00:00.000Z",
        completedAt: "2026-12-01T12:00:00.000Z",
        verification: {
          checklist: [
            { checkId: "independent_review", label: "Independent review", required: true, evidenceRequired: true, completed: true, evidence: "Approved" }
          ]
        }
      }
    ];

    const insights = computeEngineeringInsights(
      activities,
      new Map([[projectId.toString(), "VerifyLog Core"]])
    );

    expect(insights.sampleSize).toBe(2);
    expect(insights.criticalAwaitingReview.count).toBe(1);
    expect(insights.missingEvidence.count).toBe(1);
    expect(insights.projectsWithIncompleteMandatory[0].projectName).toBe("VerifyLog Core");
    expect(insights.turnaroundByProject[0].averageTurnaroundHours).toBe(4);
    expect(insights.turnaroundByProject[0].sampleSize).toBe(1);
    expect(insights.mostIncompleteChecks[0].checkId).toBe("independent_review");
    expect(insights.developerRankings).toBeUndefined();
  });
});
