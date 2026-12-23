import {
  RISK_LEVELS,
  RISK_COLORS,
  ACTIVITY_STATUS_OPTIONS,
  STATUS_COLORS,
  ACTIVITY_LIST_LIMIT
} from "../config/constants.js";
import { formatToolName } from "./format.js";

export function computeDashboardMetrics(activities = [], projectCount = 0) {
  const list = Array.isArray(activities) ? activities : [];

  const totalActivities = list.length;
  let completed = 0;
  let accepted = 0;
  let modifiedAccepted = 0;
  let rejected = 0;
  let pendingReview = 0;
  let inVerification = 0;
  let draft = 0;
  let highRisk = 0;
  let criticalRisk = 0;
  let coverageSum = 0;

  const riskCounts = {
    low: 0,
    medium: 0,
    high: 0,
    critical: 0
  };

  const statusCounts = {
    draft: 0,
    in_verification: 0,
    pending_review: 0,
    completed: 0
  };

  const toolCounts = new Map();
  const coverageByDate = new Map();

  for (const activity of list) {
    const status = activity?.status;
    const outcome = activity?.outcome;
    const risk = activity?.riskAssessment?.riskLevel;
    const coverage = Number(activity?.coverage) || 0;

    coverageSum += coverage;

    if (status === "completed") completed += 1;
    if (status === "pending_review") pendingReview += 1;
    if (status === "in_verification") inVerification += 1;
    if (status === "draft") draft += 1;

    if (Object.hasOwn(statusCounts, status)) {
      statusCounts[status] += 1;
    }

    if (outcome === "accepted") accepted += 1;
    if (outcome === "modified_accepted") modifiedAccepted += 1;
    if (outcome === "rejected") rejected += 1;

    if (risk === "high") highRisk += 1;
    if (risk === "critical") criticalRisk += 1;

    if (Object.hasOwn(riskCounts, risk)) {
      riskCounts[risk] += 1;
    }

    const toolLabel = formatToolName(activity);
    toolCounts.set(toolLabel, (toolCounts.get(toolLabel) || 0) + 1);

    if (activity?.createdAt) {
      const dateObj = new Date(activity.createdAt);
      if (!Number.isNaN(dateObj.getTime())) {
        const key = dateObj.toISOString().slice(0, 10);
        const existing = coverageByDate.get(key) || {
          date: key,
          sum: 0,
          count: 0
        };
        existing.sum += coverage;
        existing.count += 1;
        coverageByDate.set(key, existing);
      }
    }
  }

  const averageCoverage = totalActivities === 0
    ? 0
    : Number((coverageSum / totalActivities).toFixed(1));

  const riskDistribution = RISK_LEVELS.map(level => ({
    name: level.charAt(0).toUpperCase() + level.slice(1),
    key: level,
    value: riskCounts[level],
    color: RISK_COLORS[level]
  }));

  const statusDistribution = ACTIVITY_STATUS_OPTIONS.map(option => ({
    name: option.label,
    key: option.value,
    count: statusCounts[option.value] || 0,
    color: STATUS_COLORS[option.value]
  }));

  const coverageTrend = Array.from(coverageByDate.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(entry => ({
      date: entry.date,
      label: new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric"
      }).format(new Date(`${entry.date}T00:00:00`)),
      averageCoverage: Number((entry.sum / entry.count).toFixed(1)),
      activities: entry.count
    }));

  const toolUsage = Array.from(toolCounts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const recentActivities = [...list]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 8);

  return {
    totalActivities,
    completed,
    accepted,
    modifiedAccepted,
    rejected,
    pendingReview,
    inVerification,
    draft,
    averageCoverage,
    highRisk,
    criticalRisk,
    highAndCriticalRisk: highRisk + criticalRisk,
    projectCount,
    riskDistribution,
    statusDistribution,
    coverageTrend,
    toolUsage,
    recentActivities
  };
}

export function isScopePotentiallyCapped(projectActivityCounts = []) {
  return projectActivityCounts.some(count => count >= ACTIVITY_LIST_LIMIT);
}
