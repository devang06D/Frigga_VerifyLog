import mongoose from "mongoose";
import Activity from "../models/Activity.js";
import Project from "../models/Project.js";
import { ACTIVITY_CATEGORIES, RISK_LEVELS } from "../config/risk.config.js";
import { ACTIVITY_STATUS, ACTIVITY_OUTCOME } from "../config/activity.config.js";

const MS_PER_HOUR = 3600 * 1000;
const MS_PER_DAY = 24 * MS_PER_HOUR;

const safeRate = (numerator, denominator) => {
  if (!denominator || denominator <= 0) return null;
  return Number(((numerator / denominator) * 100).toFixed(1));
};

const round1 = (value) => (Number.isFinite(value) ? Number(value.toFixed(1)) : null);

/**
 * Builds a strictly allow-listed MongoDB $match stage scoped to teamId.
 * Never accepts arbitrary MongoDB operators from request input.
 */
export function buildActivityMatchStage(teamId, filters = {}) {
  const match = {
    team: teamId instanceof mongoose.Types.ObjectId
      ? teamId
      : new mongoose.Types.ObjectId(teamId)
  };

  if (!filters.includeArchived) {
    match.archived = false;
  }

  if (filters.projectId) {
    match.project = filters.projectId instanceof mongoose.Types.ObjectId
      ? filters.projectId
      : new mongoose.Types.ObjectId(filters.projectId);
  }

  if (filters.aiTool) {
    match.aiTool = String(filters.aiTool);
  }

  if (filters.category) {
    match.category = String(filters.category);
  }

  if (filters.riskLevel) {
    match["riskAssessment.riskLevel"] = String(filters.riskLevel);
  }

  if (filters.status) {
    match.status = String(filters.status);
  }

  if (filters.outcome) {
    match.outcome = String(filters.outcome);
  }

  if (filters.startDate || filters.endDate) {
    match.createdAt = {};
    if (filters.startDate) match.createdAt.$gte = new Date(filters.startDate);
    if (filters.endDate) match.createdAt.$lte = new Date(filters.endDate);
  }

  return match;
}

/**
 * Builds a MongoDB aggregation $facet pipeline for team/project overview metrics.
 */
export function buildOverviewPipeline(matchStage) {
  return [
    { $match: matchStage },
    {
      $facet: {
        summary: [
          {
            $group: {
              _id: null,
              totalActivities: { $sum: 1 },
              coverageSum: { $sum: { $ifNull: ["$coverage", 0] } },
              draft: { $sum: { $cond: [{ $eq: ["$status", "draft"] }, 1, 0] } },
              inVerification: { $sum: { $cond: [{ $eq: ["$status", "in_verification"] }, 1, 0] } },
              pendingReview: { $sum: { $cond: [{ $eq: ["$status", "pending_review"] }, 1, 0] } },
              completed: { $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] } },
              accepted: { $sum: { $cond: [{ $eq: ["$outcome", "accepted"] }, 1, 0] } },
              modifiedAccepted: { $sum: { $cond: [{ $eq: ["$outcome", "modified_accepted"] }, 1, 0] } },
              rejected: { $sum: { $cond: [{ $eq: ["$outcome", "rejected"] }, 1, 0] } },
              pendingOutcome: { $sum: { $cond: [{ $eq: ["$outcome", "pending"] }, 1, 0] } },
              reviewedCompleted: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $eq: ["$status", "completed"] },
                        { $in: ["$outcome", ["accepted", "modified_accepted", "rejected"]] }
                      ]
                    },
                    1,
                    0
                  ]
                }
              },
              highRiskAwaitingVerification: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $eq: ["$riskAssessment.riskLevel", "high"] },
                        { $in: ["$status", ["draft", "in_verification"]] }
                      ]
                    },
                    1,
                    0
                  ]
                }
              },
              criticalRiskAwaitingReview: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $eq: ["$riskAssessment.riskLevel", "critical"] },
                        { $eq: ["$status", "pending_review"] }
                      ]
                    },
                    1,
                    0
                  ]
                }
              }
            }
          }
        ],
        turnaround: [
          {
            $match: {
              status: "completed",
              submittedAt: { $ne: null },
              completedAt: { $ne: null }
            }
          },
          {
            $project: {
              diffMs: { $subtract: ["$completedAt", "$submittedAt"] }
            }
          },
          { $match: { diffMs: { $gte: 0 } } },
          {
            $group: {
              _id: null,
              avgMs: { $avg: "$diffMs" },
              sampleSize: { $sum: 1 }
            }
          }
        ],
        byRisk: [
          { $group: { _id: "$riskAssessment.riskLevel", count: { $sum: 1 } } }
        ],
        byTool: [
          {
            $group: {
              _id: {
                $cond: [
                  {
                    $and: [
                      { $eq: ["$aiTool", "Other"] },
                      { $gt: [{ $strLenCP: { $ifNull: ["$customToolName", ""] } }, 0] }
                    ]
                  },
                  "$customToolName",
                  "$aiTool"
                ]
              },
              count: { $sum: 1 },
              accepted: { $sum: { $cond: [{ $eq: ["$outcome", "accepted"] }, 1, 0] } },
              modifiedAccepted: { $sum: { $cond: [{ $eq: ["$outcome", "modified_accepted"] }, 1, 0] } },
              rejected: { $sum: { $cond: [{ $eq: ["$outcome", "rejected"] }, 1, 0] } },
              pending: { $sum: { $cond: [{ $eq: ["$outcome", "pending"] }, 1, 0] } }
            }
          },
          { $sort: { count: -1 } }
        ],
        byCategory: [
          {
            $group: {
              _id: "$category",
              count: { $sum: 1 },
              modifiedAccepted: { $sum: { $cond: [{ $eq: ["$outcome", "modified_accepted"] }, 1, 0] } },
              rejected: { $sum: { $cond: [{ $eq: ["$outcome", "rejected"] }, 1, 0] } },
              accepted: { $sum: { $cond: [{ $eq: ["$outcome", "accepted"] }, 1, 0] } },
              coverageSum: { $sum: { $ifNull: ["$coverage", 0] } }
            }
          },
          { $sort: { count: -1 } }
        ],
        mandatoryChecks: [
          { $unwind: "$verification.checklist" },
          { $match: { "verification.checklist.required": true } },
          {
            $group: {
              _id: null,
              totalMandatory: { $sum: 1 },
              completedMandatory: {
                $sum: { $cond: [{ $eq: ["$verification.checklist.completed", true] }, 1, 0] }
              }
            }
          }
        ]
      }
    }
  ];
}

export function normalizeOverviewFacet(facetDoc = {}) {
  const s = facetDoc.summary?.[0] || {};
  const total = s.totalActivities || 0;
  const reviewedCompleted = s.reviewedCompleted || 0;
  const accepted = s.accepted || 0;
  const modifiedAccepted = s.modifiedAccepted || 0;
  const rejected = s.rejected || 0;
  const completed = s.completed || 0;

  const turnaround = facetDoc.turnaround?.[0];
  const averageReviewTurnaroundHours = turnaround && turnaround.sampleSize > 0
    ? round1(turnaround.avgMs / MS_PER_HOUR)
    : null;

  const mandatory = facetDoc.mandatoryChecks?.[0];
  const totalMandatoryChecks = mandatory?.totalMandatory || 0;
  const completedMandatoryChecks = mandatory?.completedMandatory || 0;

  const riskCounts = Object.fromEntries(Object.values(RISK_LEVELS).map(level => [level, 0]));
  for (const row of facetDoc.byRisk || []) {
    if (row._id && Object.hasOwn(riskCounts, row._id)) {
      riskCounts[row._id] = row.count;
    }
  }

  const statusDistribution = Object.values(ACTIVITY_STATUS).map(status => ({
    key: status,
    count:
      status === "draft"
        ? (s.draft || 0)
        : status === "in_verification"
          ? (s.inVerification || 0)
          : status === "pending_review"
            ? (s.pendingReview || 0)
            : completed
  }));

  const outcomeDistribution = Object.values(ACTIVITY_OUTCOME).map(outcome => ({
    key: outcome,
    count:
      outcome === "accepted"
        ? accepted
        : outcome === "modified_accepted"
          ? modifiedAccepted
          : outcome === "rejected"
            ? rejected
            : (s.pendingOutcome || 0)
  }));

  const aiToolDistribution = (facetDoc.byTool || []).map(row => ({
    name: row._id || "Unknown",
    count: row.count,
    accepted: row.accepted,
    modifiedAccepted: row.modifiedAccepted,
    rejected: row.rejected,
    pending: row.pending
  }));

  const categoryDistribution = (facetDoc.byCategory || [])
    .filter(row => !row._id || ACTIVITY_CATEGORIES.includes(row._id))
    .map(row => ({
      category: row._id || "other",
      count: row.count,
      accepted: row.accepted,
      modifiedAccepted: row.modifiedAccepted,
      rejected: row.rejected,
      averageCoverage: row.count > 0 ? round1(row.coverageSum / row.count) : null
    }));

  return {
    totalActivities: total,
    draft: s.draft || 0,
    inVerification: s.inVerification || 0,
    pendingReview: s.pendingReview || 0,
    completed,
    accepted,
    modifiedAccepted,
    rejected,
    pendingOutcome: s.pendingOutcome || 0,
    reviewedCompletedCount: reviewedCompleted,
    averageCoverage: total > 0 ? round1((s.coverageSum || 0) / total) : null,
    highRiskAwaitingVerification: s.highRiskAwaitingVerification || 0,
    criticalRiskAwaitingReview: s.criticalRiskAwaitingReview || 0,
    averageReviewTurnaroundHours,
    reviewTurnaroundSampleSize: turnaround?.sampleSize || 0,
    verificationCompletionRate: safeRate(completed, total),
    acceptanceRate: safeRate(accepted + modifiedAccepted, reviewedCompleted),
    modificationRate: safeRate(modifiedAccepted, reviewedCompleted),
    rejectionRate: safeRate(rejected, reviewedCompleted),
    mandatoryChecksCompletion: {
      completed: completedMandatoryChecks,
      total: totalMandatoryChecks,
      rate: safeRate(completedMandatoryChecks, totalMandatoryChecks)
    },
    riskDistribution: Object.values(RISK_LEVELS).map(level => ({
      key: level,
      value: riskCounts[level]
    })),
    statusDistribution,
    outcomeDistribution,
    aiToolDistribution,
    categoryDistribution
  };
}

/**
 * Computes UTC bucket key for "day" (YYYY-MM-DD) or ISO-style week start (Monday YYYY-MM-DD).
 */
export function getBucketKey(dateValue, interval = "day") {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return null;

  if (interval === "week") {
    const utcDay = date.getUTCDay();
    const diffToMonday = utcDay === 0 ? -6 : 1 - utcDay;
    const monday = new Date(Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate() + diffToMonday
    ));
    return monday.toISOString().slice(0, 10);
  }

  return date.toISOString().slice(0, 10);
}

export function enumerateBuckets(startDate, endDate, interval = "day") {
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
    return [];
  }

  const buckets = [];
  let cursorKey = getBucketKey(start, interval);
  const endKey = getBucketKey(end, interval);
  const stepMs = interval === "week" ? 7 * MS_PER_DAY : MS_PER_DAY;
  let guard = 0;

  while (cursorKey && cursorKey <= endKey && guard < 400) {
    buckets.push(cursorKey);
    const nextDate = new Date(new Date(`${cursorKey}T00:00:00.000Z`).getTime() + stepMs);
    cursorKey = nextDate.toISOString().slice(0, 10);
    guard += 1;
  }

  return buckets;
}

export function computeTrendsSeries(activities = [], { interval = "day", startDate = null, endDate = null } = {}) {
  const bucketsMap = new Map();

  const ensureBucket = (key) => {
    if (!bucketsMap.has(key)) {
      bucketsMap.set(key, {
        period: key,
        created: 0,
        completed: 0,
        reviewsCompleted: 0,
        currentCoverageSumByCreation: 0,
        currentCoverageCountByCreation: 0,
        completedCoverageSum: 0,
        completedCoverageCount: 0,
        riskLow: 0,
        riskMedium: 0,
        riskHigh: 0,
        riskCritical: 0
      });
    }
    return bucketsMap.get(key);
  };

  // Pre-fill contiguous empty periods only when bounds are known (bounded max 366 days)
  if (startDate && endDate) {
    for (const key of enumerateBuckets(startDate, endDate, interval)) {
      ensureBucket(key);
    }
  }

  for (const activity of activities) {
    const coverage = Number(activity?.coverage) || 0;
    const risk = activity?.riskAssessment?.riskLevel;

    if (activity?.createdAt) {
      const key = getBucketKey(activity.createdAt, interval);
      if (key) {
        const bucket = ensureBucket(key);
        bucket.created += 1;
        bucket.currentCoverageSumByCreation += coverage;
        bucket.currentCoverageCountByCreation += 1;
        if (risk === "low") bucket.riskLow += 1;
        if (risk === "medium") bucket.riskMedium += 1;
        if (risk === "high") bucket.riskHigh += 1;
        if (risk === "critical") bucket.riskCritical += 1;
      }
    }

    if (activity?.status === "completed" && activity?.completedAt) {
      const key = getBucketKey(activity.completedAt, interval);
      if (key) {
        const bucket = ensureBucket(key);
        bucket.completed += 1;
        bucket.completedCoverageSum += coverage;
        bucket.completedCoverageCount += 1;
      }
    }

    const reviewedAt = activity?.review?.reviewedAt || (activity?.status === "completed" ? activity?.completedAt : null);
    if (reviewedAt && activity?.status === "completed") {
      const key = getBucketKey(reviewedAt, interval);
      if (key) {
        ensureBucket(key).reviewsCompleted += 1;
      }
    }
  }

  const series = Array.from(bucketsMap.values())
    .sort((a, b) => a.period.localeCompare(b.period))
    .map(b => ({
      period: b.period,
      created: b.created,
      completed: b.completed,
      reviewsCompleted: b.reviewsCompleted,
      averageCurrentCoverageByCreation: b.currentCoverageCountByCreation > 0
        ? round1(b.currentCoverageSumByCreation / b.currentCoverageCountByCreation)
        : null,
      averageCompletedCoverage: b.completedCoverageCount > 0
        ? round1(b.completedCoverageSum / b.completedCoverageCount)
        : null,
      riskLow: b.riskLow,
      riskMedium: b.riskMedium,
      riskHigh: b.riskHigh,
      riskCritical: b.riskCritical
    }));

  return {
    interval,
    series,
    notes: {
      coverageByCreation:
        "Reflects each activity's current stored verification coverage grouped by creation date, not historical coverage snapshots.",
      coverageByCompletion:
        "Reflects stored verification coverage of completed activities grouped by completion date."
    }
  };
}

export function computeEngineeringInsights(activities = [], projectNameMap = new Map()) {
  const criticalAwaitingReview = [];
  const highAwaitingVerification = [];
  const missingEvidenceActivities = [];
  const incompleteChecksMap = new Map();
  const projectMap = new Map();
  const toolOutcomesMap = new Map();
  const categoryStatsMap = new Map();

  for (const activity of activities) {
    const activityId = activity?._id?.toString?.() || "";
    const projectId = activity?.project?.toString?.() || "";
    const projectName = projectNameMap.get(projectId) || "Unknown project";
    const risk = activity?.riskAssessment?.riskLevel;
    const status = activity?.status;
    const outcome = activity?.outcome;
    const toolName = activity?.aiTool === "Other" && activity?.customToolName
      ? activity.customToolName
      : (activity?.aiTool || "Unknown");
    const category = activity?.category || "other";

    if (risk === "critical" && status === "pending_review") {
      criticalAwaitingReview.push({
        id: activityId,
        title: activity.title,
        projectName,
        coverage: Number(activity.coverage) || 0,
        submittedAt: activity.submittedAt || null
      });
    }

    if (risk === "high" && ["draft", "in_verification"].includes(status)) {
      highAwaitingVerification.push({
        id: activityId,
        title: activity.title,
        projectName,
        coverage: Number(activity.coverage) || 0,
        status
      });
    }

    // Project stats
    const pStat = projectMap.get(projectId) || {
      projectId,
      projectName,
      totalActivities: 0,
      incompleteMandatoryActivities: 0,
      turnaroundSumMs: 0,
      turnaroundCount: 0
    };
    pStat.totalActivities += 1;

    const checklist = Array.isArray(activity?.verification?.checklist)
      ? activity.verification.checklist
      : [];

    let hasIncompleteMandatory = false;
    let hasMissingEvidence = false;

    for (const check of checklist) {
      const checkStat = incompleteChecksMap.get(check.checkId) || {
        checkId: check.checkId,
        label: check.label || check.checkId,
        incompleteCount: 0,
        totalApplicable: 0
      };
      checkStat.totalApplicable += 1;
      if (!check.completed) {
        checkStat.incompleteCount += 1;
        if (check.required) hasIncompleteMandatory = true;
      }
      if (
        check.required &&
        check.evidenceRequired &&
        (!check.completed || typeof check.evidence !== "string" || !check.evidence.trim())
      ) {
        hasMissingEvidence = true;
      }
      incompleteChecksMap.set(check.checkId, checkStat);
    }

    if (hasIncompleteMandatory && status !== "completed") {
      pStat.incompleteMandatoryActivities += 1;
    }

    if (hasMissingEvidence && status !== "completed") {
      missingEvidenceActivities.push({
        id: activityId,
        title: activity.title,
        projectName,
        riskLevel: risk,
        status
      });
    }

    if (status === "completed" && activity.submittedAt && activity.completedAt) {
      const diffMs = new Date(activity.completedAt).getTime() - new Date(activity.submittedAt).getTime();
      if (Number.isFinite(diffMs) && diffMs >= 0) {
        pStat.turnaroundSumMs += diffMs;
        pStat.turnaroundCount += 1;
      }
    }

    projectMap.set(projectId, pStat);

    // AI tool review outcomes (non-causal, includes sample size)
    const tStat = toolOutcomesMap.get(toolName) || {
      aiTool: toolName,
      total: 0,
      reviewed: 0,
      accepted: 0,
      modifiedAccepted: 0,
      rejected: 0
    };
    tStat.total += 1;
    if (status === "completed" && ["accepted", "modified_accepted", "rejected"].includes(outcome)) {
      tStat.reviewed += 1;
      if (outcome === "accepted") tStat.accepted += 1;
      if (outcome === "modified_accepted") tStat.modifiedAccepted += 1;
      if (outcome === "rejected") tStat.rejected += 1;
    }
    toolOutcomesMap.set(toolName, tStat);

    // Category modification rates
    const cStat = categoryStatsMap.get(category) || {
      category,
      total: 0,
      reviewed: 0,
      modifiedAccepted: 0,
      rejected: 0
    };
    cStat.total += 1;
    if (status === "completed" && ["accepted", "modified_accepted", "rejected"].includes(outcome)) {
      cStat.reviewed += 1;
      if (outcome === "modified_accepted") cStat.modifiedAccepted += 1;
      if (outcome === "rejected") cStat.rejected += 1;
    }
    categoryStatsMap.set(category, cStat);
  }

  const projectsWithIncompleteMandatory = Array.from(projectMap.values())
    .filter(p => p.incompleteMandatoryActivities > 0)
    .sort((a, b) => b.incompleteMandatoryActivities - a.incompleteMandatoryActivities)
    .map(p => ({
      projectId: p.projectId,
      projectName: p.projectName,
      incompleteMandatoryActivities: p.incompleteMandatoryActivities,
      totalActivities: p.totalActivities
    }));

  const turnaroundByProject = Array.from(projectMap.values())
    .map(p => ({
      projectId: p.projectId,
      projectName: p.projectName,
      averageTurnaroundHours: p.turnaroundCount > 0
        ? round1(p.turnaroundSumMs / p.turnaroundCount / MS_PER_HOUR)
        : null,
      sampleSize: p.turnaroundCount
    }))
    .sort((a, b) => (b.averageTurnaroundHours ?? -1) - (a.averageTurnaroundHours ?? -1));

  const mostIncompleteChecks = Array.from(incompleteChecksMap.values())
    .map(c => ({
      ...c,
      incompleteRate: safeRate(c.incompleteCount, c.totalApplicable)
    }))
    .sort((a, b) => b.incompleteCount - a.incompleteCount);

  const aiToolOutcomes = Array.from(toolOutcomesMap.values())
    .map(t => ({
      ...t,
      acceptanceRate: safeRate(t.accepted + t.modifiedAccepted, t.reviewed),
      modificationRate: safeRate(t.modifiedAccepted, t.reviewed),
      rejectionRate: safeRate(t.rejected, t.reviewed)
    }))
    .sort((a, b) => b.total - a.total);

  const categoryModificationRates = Array.from(categoryStatsMap.values())
    .map(c => ({
      ...c,
      modificationRate: safeRate(c.modifiedAccepted, c.reviewed),
      rejectionRate: safeRate(c.rejected, c.reviewed)
    }))
    .sort((a, b) => (b.modificationRate ?? -1) - (a.modificationRate ?? -1));

  return {
    sampleSize: activities.length,
    criticalAwaitingReview: {
      count: criticalAwaitingReview.length,
      items: criticalAwaitingReview.slice(0, 10)
    },
    highAwaitingVerification: {
      count: highAwaitingVerification.length,
      items: highAwaitingVerification.slice(0, 10)
    },
    missingEvidence: {
      count: missingEvidenceActivities.length,
      items: missingEvidenceActivities.slice(0, 10)
    },
    projectsWithIncompleteMandatory,
    turnaroundByProject,
    mostIncompleteChecks,
    aiToolOutcomes,
    categoryModificationRates,
    methodologyNote:
      "Comparative distributions reflect observed sample counts only and do not imply causal differences between AI tools or categories. Individual developer rankings are intentionally omitted."
  };
}

export async function verifyProjectBelongsToTeam(teamId, projectId) {
  if (!projectId) return null;
  const project = await Project.findOne({ _id: projectId, team: teamId }).lean();
  return project || false;
}

export async function getAnalyticsOverview(teamId, filters) {
  const match = buildActivityMatchStage(teamId, filters);
  const [facetDoc] = await Activity.aggregate(buildOverviewPipeline(match));
  const metrics = normalizeOverviewFacet(facetDoc || {});
  const projectCount = filters.projectId
    ? 1
    : await Project.countDocuments({ team: teamId });

  return {
    scope: {
      teamId: teamId.toString(),
      projectId: filters.projectId || null,
      projectCount,
      startDate: filters.startDateRaw,
      endDate: filters.endDateRaw,
      includeArchived: Boolean(filters.includeArchived),
      timezone: "UTC"
    },
    coverageNote:
      "Verification coverage measures completion of weighted verification requirements — not AI correctness, software accuracy, security guarantees, or developer productivity.",
    metrics
  };
}

export async function getAnalyticsTrends(teamId, filters) {
  const match = buildActivityMatchStage(teamId, filters);
  const docs = await Activity.find(match)
    .select("createdAt completedAt status coverage riskAssessment.riskLevel review.reviewedAt")
    .lean();

  const trends = computeTrendsSeries(docs, {
    interval: filters.interval,
    startDate: filters.startDate,
    endDate: filters.endDate
  });

  return {
    scope: {
      teamId: teamId.toString(),
      projectId: filters.projectId || null,
      startDate: filters.startDateRaw,
      endDate: filters.endDateRaw,
      includeArchived: Boolean(filters.includeArchived),
      timezone: "UTC"
    },
    ...trends
  };
}

export async function getAnalyticsInsights(teamId, filters) {
  const match = buildActivityMatchStage(teamId, filters);
  const [docs, projects] = await Promise.all([
    Activity.find(match)
      .select("title project aiTool customToolName category status outcome coverage riskAssessment.riskLevel verification.checklist submittedAt completedAt")
      .lean(),
    Project.find({ team: teamId }).select("name").lean()
  ]);

  const projectNameMap = new Map(
    projects.map(p => [p._id.toString(), p.name])
  );

  return {
    scope: {
      teamId: teamId.toString(),
      projectId: filters.projectId || null,
      startDate: filters.startDateRaw,
      endDate: filters.endDateRaw,
      includeArchived: Boolean(filters.includeArchived),
      timezone: "UTC"
    },
    insights: computeEngineeringInsights(docs, projectNameMap)
  };
}
