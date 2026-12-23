import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  RefreshCw,
  Info,
  ChartNoAxesCombined,
  FileText,
  Clock,
  CheckCircle2,
  ShieldAlert,
  TrendingUp
} from "lucide-react";

import useWorkspace from "../hooks/useWorkspace";
import { analyticsApi } from "../api/analytics.api";
import {
  AI_TOOLS,
  ACTIVITY_CATEGORIES,
  RISK_LEVELS,
  ACTIVITY_STATUS_OPTIONS,
  ACTIVITY_OUTCOME_OPTIONS
} from "../config/constants";
import { getApiError, isCanceledError } from "../utils/apiError";
import { getEntityId } from "../utils/format";

import PageHeader from "../components/ui/PageHeader";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Select from "../components/ui/Select";
import Input from "../components/ui/Input";
import EmptyState from "../components/ui/EmptyState";
import ErrorState from "../components/ui/ErrorState";
import LoadingSkeleton from "../components/ui/LoadingSkeleton";
import MetricCard from "../components/dashboard/MetricCard";
import AnalyticsChartsAdvanced from "../components/analytics/AnalyticsChartsAdvanced";
import EngineeringInsights from "../components/analytics/EngineeringInsights";

const fmtRate = (value) => (value === null || value === undefined ? "N/A" : `${value}%`);

export default function Analytics() {
  const {
    teams,
    selectedTeam,
    selectedTeamId,
    projects,
    selectedProjectId,
    loadingTeams
  } = useWorkspace();

  const [projectFilter, setProjectFilter] = useState(selectedProjectId || "");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [interval, setInterval] = useState("day");
  const [riskFilter, setRiskFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [outcomeFilter, setOutcomeFilter] = useState("");
  const [toolFilter, setToolFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [includeArchived, setIncludeArchived] = useState(false);

  const [overview, setOverview] = useState(null);
  const [trends, setTrends] = useState(null);
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const effectiveProjectId =
    projectFilter && projects.some(p => getEntityId(p) === projectFilter)
      ? projectFilter
      : "";

  const loadAnalytics = useCallback(async (signal) => {
    if (!selectedTeamId) {
      setOverview(null);
      setTrends(null);
      setInsights(null);
      setError("");
      setLoading(false);
      return;
    }

    const filters = {
      projectId: effectiveProjectId || undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      interval,
      riskLevel: riskFilter || undefined,
      status: statusFilter || undefined,
      outcome: outcomeFilter || undefined,
      aiTool: toolFilter || undefined,
      category: categoryFilter || undefined,
      includeArchived: includeArchived ? "true" : "false"
    };

    setLoading(true);
    setError("");

    try {
      const [overviewData, trendsData, insightsData] = await Promise.all([
        analyticsApi.getOverview(selectedTeamId, filters, { signal }),
        analyticsApi.getTrends(selectedTeamId, filters, { signal }),
        analyticsApi.getInsights(selectedTeamId, filters, { signal })
      ]);

      setOverview(overviewData);
      setTrends(trendsData);
      setInsights(insightsData.insights);
    } catch (err) {
      if (isCanceledError(err)) return;
      setError(getApiError(err));
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, [
    selectedTeamId,
    effectiveProjectId,
    startDate,
    endDate,
    interval,
    riskFilter,
    statusFilter,
    outcomeFilter,
    toolFilter,
    categoryFilter,
    includeArchived
  ]);

  useEffect(() => {
    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (!controller.signal.aborted) {
        loadAnalytics(controller.signal);
      }
    });
    return () => controller.abort();
  }, [loadAnalytics]);

  const resetFilters = () => {
    setProjectFilter("");
    setStartDate("");
    setEndDate("");
    setInterval("day");
    setRiskFilter("");
    setStatusFilter("");
    setOutcomeFilter("");
    setToolFilter("");
    setCategoryFilter("");
    setIncludeArchived(false);
  };

  const hasFilters = Boolean(
    projectFilter ||
    startDate ||
    endDate ||
    riskFilter ||
    statusFilter ||
    outcomeFilter ||
    toolFilter ||
    categoryFilter ||
    includeArchived
  );

  const metrics = overview?.metrics;

  if (!loadingTeams && teams.length === 0) {
    return (
      <div>
        <PageHeader title="Analytics & Insights" description="Server-aggregated verification metrics and deterministic engineering insights." />
        <EmptyState
          icon={ChartNoAxesCombined}
          title="Create a team workspace first"
          description="Analytics aggregate activities across authorized teams and projects."
          action={
            <Link to="/team">
              <Button>Go to Team Management</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics & Insights"
        description={
          selectedTeam
            ? `MongoDB-aggregated engineering verification metrics for ${selectedTeam.name} (UTC).`
            : "Verification metrics, time-series trends, and explainable insights."
        }
        actions={
          <>
            <Link to="/reports">
              <Button variant="secondary" size="sm">
                <FileText size={15} />
                Reports Center
              </Button>
            </Link>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => loadAnalytics()}
              loading={loading}
              disabled={!selectedTeamId}
            >
              <RefreshCw size={15} />
              Refresh
            </Button>
          </>
        }
        className="mb-0"
      />

      {/* Explicit coverage interpretation notice */}
      <div className="flex items-start gap-2 rounded-lg border border-border bg-surface/60 px-4 py-2.5 text-xs text-muted">
        <Info size={14} className="mt-0.5 shrink-0 text-primary" />
        <span>
          {overview?.coverageNote ||
            "Verification coverage measures completion of weighted verification requirements — not AI correctness, software accuracy, security guarantees, or developer productivity."}
          {" "}Date range filters apply to activity creation timestamps (<code className="text-foreground">createdAt</code>, UTC).
        </span>
      </div>

      {/* Filters */}
      <Card className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Select
            label="Project"
            value={projectFilter}
            onChange={e => setProjectFilter(e.target.value)}
            placeholder="All projects"
            options={projects.map(p => ({ value: getEntityId(p), label: p.name }))}
            className="py-2 text-xs"
            containerClassName="space-y-1"
          />

          <Input
            label="Start date (UTC)"
            type="date"
            value={startDate}
            onChange={e => setStartDate(e.target.value)}
            className="py-2 text-xs"
          />

          <Input
            label="End date (UTC)"
            type="date"
            value={endDate}
            onChange={e => setEndDate(e.target.value)}
            className="py-2 text-xs"
          />

          <Select
            label="Trend interval"
            value={interval}
            onChange={e => setInterval(e.target.value)}
            options={[
              { value: "day", label: "Daily" },
              { value: "week", label: "Weekly (Mon UTC)" }
            ]}
            className="py-2 text-xs"
            containerClassName="space-y-1"
          />

          <Select
            label="Risk level"
            value={riskFilter}
            onChange={e => setRiskFilter(e.target.value)}
            placeholder="All risks"
            options={RISK_LEVELS.map(r => ({
              value: r,
              label: r.charAt(0).toUpperCase() + r.slice(1)
            }))}
            className="py-2 text-xs"
            containerClassName="space-y-1"
          />

          <Select
            label="AI tool"
            value={toolFilter}
            onChange={e => setToolFilter(e.target.value)}
            placeholder="All AI tools"
            options={AI_TOOLS.map(t => ({ value: t, label: t }))}
            className="py-2 text-xs"
            containerClassName="space-y-1"
          />

          <Select
            label="Category"
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value)}
            placeholder="All categories"
            options={ACTIVITY_CATEGORIES.map(c => ({ value: c.value, label: c.label }))}
            className="py-2 text-xs"
            containerClassName="space-y-1"
          />

          <Select
            label="Status"
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            placeholder="All statuses"
            options={ACTIVITY_STATUS_OPTIONS}
            className="py-2 text-xs"
            containerClassName="space-y-1"
          />

          <Select
            label="Outcome"
            value={outcomeFilter}
            onChange={e => setOutcomeFilter(e.target.value)}
            placeholder="All outcomes"
            options={ACTIVITY_OUTCOME_OPTIONS}
            className="py-2 text-xs"
            containerClassName="space-y-1"
          />

          <div className="flex flex-col justify-end gap-2">
            <label className="flex items-center gap-2 text-xs text-muted cursor-pointer">
              <input
                type="checkbox"
                checked={includeArchived}
                onChange={e => setIncludeArchived(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-primary"
              />
              Include archived
            </label>
            <Button
              variant="secondary"
              size="sm"
              disabled={!hasFilters}
              onClick={resetFilters}
            >
              Reset filters
            </Button>
          </div>
        </div>
      </Card>

      {error && (
        <ErrorState title="Unable to load analytics" message={error} onRetry={() => loadAnalytics()} />
      )}

      {!error && loading && !metrics && (
        <div className="space-y-6">
          <LoadingSkeleton variant="cards" count={4} />
          <LoadingSkeleton variant="table" count={5} />
        </div>
      )}

      {!error && metrics && (
        <>
          {/* Primary KPI Row */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              title="Total AI Activities"
              value={metrics.totalActivities}
              subtitle={`${metrics.draft} draft · ${metrics.inVerification} verifying · ${metrics.pendingReview} awaiting review`}
              icon={ChartNoAxesCombined}
              accent="primary"
            />
            <MetricCard
              title="Avg. Verification Coverage"
              value={fmtRate(metrics.averageCoverage)}
              subtitle="Requirement completion (not correctness)"
              icon={TrendingUp}
              accent="info"
            />
            <MetricCard
              title="Avg. Review Turnaround"
              value={metrics.averageReviewTurnaroundHours !== null ? `${metrics.averageReviewTurnaroundHours} h` : "N/A"}
              subtitle={`From submission to completion (n=${metrics.reviewTurnaroundSampleSize})`}
              icon={Clock}
              accent="warning"
            />
            <MetricCard
              title="Mandatory Checks Done"
              value={fmtRate(metrics.mandatoryChecksCompletion?.rate)}
              subtitle={`${metrics.mandatoryChecksCompletion?.completed || 0} / ${metrics.mandatoryChecksCompletion?.total || 0} required checks`}
              icon={CheckCircle2}
              accent="success"
            />
          </div>

          {/* Rates KPI Row */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              title="Completion Rate"
              value={fmtRate(metrics.verificationCompletionRate)}
              subtitle={`${metrics.completed} / ${metrics.totalActivities} completed`}
              accent="primary"
            />
            <MetricCard
              title="Acceptance Rate"
              value={fmtRate(metrics.acceptanceRate)}
              subtitle={`Accepted + modified (n=${metrics.reviewedCompletedCount} reviewed)`}
              accent="success"
            />
            <MetricCard
              title="Modification Rate"
              value={fmtRate(metrics.modificationRate)}
              subtitle={`${metrics.modifiedAccepted} modified & accepted`}
              accent="info"
            />
            <MetricCard
              title="Rejection Rate"
              value={fmtRate(metrics.rejectionRate)}
              subtitle={`${metrics.rejected} rejected · ${metrics.criticalRiskAwaitingReview} critical awaiting review`}
              icon={ShieldAlert}
              accent="danger"
            />
          </div>

          {/* Charts */}
          <AnalyticsChartsAdvanced metrics={metrics} trends={trends} />

          {/* Explainable Engineering Insights */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold tracking-tight text-foreground">
              Engineering Insights &amp; Verification Bottlenecks
            </h2>
            <EngineeringInsights insights={insights} />
          </div>
        </>
      )}
    </div>
  );
}
