import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Activity as ActivityIcon,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FolderKanban,
  ShieldAlert,
  TrendingUp,
  ThumbsUp,
  GitMerge,
  XCircle,
  RefreshCw,
  Plus,
  Users,
  ArrowRight,
  Info
} from "lucide-react";

import useAuth from "../hooks/useAuth";
import useWorkspace from "../hooks/useWorkspace";
import useScopedActivities from "../hooks/useScopedActivities";
import {
  ACTIVITY_LIST_LIMIT,
  hasRolePermission,
  PERMISSIONS
} from "../config/constants";
import { computeDashboardMetrics } from "../utils/analytics";
import {
  getEntityId,
  formatToolName,
  formatDate,
  formatPercentage,
  buildActivityUrl
} from "../utils/format";

import PageHeader from "../components/ui/PageHeader";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import ProgressBar from "../components/ui/ProgressBar";
import DataTable from "../components/ui/DataTable";
import EmptyState from "../components/ui/EmptyState";
import ErrorState from "../components/ui/ErrorState";
import LoadingSkeleton from "../components/ui/LoadingSkeleton";
import MetricCard from "../components/dashboard/MetricCard";
import AnalyticsCharts from "../components/dashboard/AnalyticsCharts";

export default function Dashboard() {
  const { user } = useAuth();
  const {
    teams,
    selectedTeam,
    selectedTeamId,
    projects,
    selectedProject,
    selectedProjectId,
    currentRole,
    loadingTeams,
    loadingProjects,
    teamsError,
    projectsError,
    refreshTeams,
    refreshProjects
  } = useWorkspace();

  const {
    activities,
    loading: loadingActivities,
    error: activitiesError,
    isCapped,
    refresh: refreshActivities
  } = useScopedActivities({
    teamId: selectedTeamId,
    projects,
    projectId: selectedProjectId
  });

  const projectScopeCount = selectedProject ? 1 : projects.length;
  const metrics = useMemo(
    () => computeDashboardMetrics(activities, projectScopeCount),
    [activities, projectScopeCount]
  );

  const canCreateActivity = hasRolePermission(currentRole, PERMISSIONS.ACTIVITY_CREATE);
  const activeProjects = projects.filter(p => p.status === "active");
  const isLoading = loadingTeams || loadingProjects || loadingActivities;
  const combinedError = teamsError || projectsError || activitiesError;

  const handleRefresh = async () => {
    await refreshTeams(selectedTeamId);
    if (selectedTeamId) {
      await refreshProjects(selectedTeamId, selectedProjectId || "");
      await refreshActivities();
    }
  };

  const recentColumns = [
    {
      key: "title",
      header: "Activity Title",
      render: row => {
        const teamId = row._teamId || selectedTeamId;
        const projectId = row._projectId || getEntityId(row.project);
        const activityId = getEntityId(row);
        return (
          <div className="min-w-[180px] max-w-[260px]">
            <Link
              to={buildActivityUrl(teamId, projectId, activityId)}
              className="font-semibold text-foreground hover:text-primary"
            >
              {row.title}
            </Link>
            {!selectedProjectId && row._projectName && (
              <p className="mt-0.5 truncate text-xs text-muted">
                {row._projectName}
              </p>
            )}
          </div>
        );
      }
    },
    {
      key: "aiTool",
      header: "AI Tool",
      cellClassName: "whitespace-nowrap text-xs text-foreground",
      render: row => formatToolName(row)
    },
    {
      key: "risk",
      header: "Risk Level",
      render: row => <Badge value={row.riskAssessment?.riskLevel} />
    },
    {
      key: "coverage",
      header: "Verification Coverage",
      render: row => (
        <div className="w-28">
          <div className="mb-1 flex justify-between text-[11px]">
            <span className="font-semibold text-foreground">
              {formatPercentage(row.coverage)}
            </span>
          </div>
          <ProgressBar
            value={row.coverage}
            threshold={row.verification?.minimumCoverage}
            size="sm"
          />
        </div>
      )
    },
    {
      key: "status",
      header: "Status",
      render: row => <Badge value={row.status} />
    },
    {
      key: "createdAt",
      header: "Created",
      cellClassName: "whitespace-nowrap text-xs text-muted",
      render: row => formatDate(row.createdAt)
    },
    {
      key: "action",
      header: "Action",
      headerClassName: "text-right",
      cellClassName: "text-right whitespace-nowrap",
      render: row => {
        const teamId = row._teamId || selectedTeamId;
        const projectId = row._projectId || getEntityId(row.project);
        const activityId = getEntityId(row);
        return (
          <Link
            to={buildActivityUrl(teamId, projectId, activityId)}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium text-primary hover:border-primary/40 hover:bg-surface"
          >
            View
            <ArrowRight size={12} />
          </Link>
        );
      }
    }
  ];

  // Empty workspace (no teams yet)
  if (!loadingTeams && !teamsError && teams.length === 0) {
    return (
      <div>
        <PageHeader
          title={`Welcome, ${user?.name || "Engineer"}`}
          description="AI-assisted development. Human-verified decisions."
        />
        <EmptyState
          icon={Users}
          title="Set up your first workspace team"
          description="Create a team to organize projects, invite developers and independent reviewers, and track AI-assisted development metrics in real time."
          action={
            <Link to="/team">
              <Button>
                <Plus size={16} />
                Create a team
              </Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description={
          selectedProject
            ? `Live verification metrics for ${selectedProject.name} (${selectedTeam?.name || "Team"}).`
            : selectedTeam
              ? `Live verification metrics across ${selectedTeam.name}.`
              : "Overview of AI-assisted development verification activity."
        }
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleRefresh}
              loading={isLoading}
            >
              <RefreshCw size={15} />
              Refresh
            </Button>
            {canCreateActivity && activeProjects.length > 0 && (
              <Link to="/activities/new">
                <Button size="sm">
                  <Plus size={15} />
                  Log Activity
                </Button>
              </Link>
            )}
          </>
        }
        className="mb-0"
      />

      {/* Scope and accuracy notice */}
      <div className="flex flex-col gap-2">
        <div className="flex items-start gap-2 rounded-lg border border-border bg-surface/60 px-4 py-2.5 text-xs text-muted">
          <Info size={14} className="mt-0.5 shrink-0 text-primary" />
          <span>
            Metrics are calculated from active (non-archived) records returned by the authorized VerifyLog API.
            Verification coverage indicates completion of required verification checks — not AI code correctness or trustworthiness.
          </span>
        </div>

        {isCapped && (
          <div className="flex items-center gap-2 rounded-lg border border-warning/30 bg-warning/10 px-4 py-2.5 text-xs text-warning">
            <Info size={14} className="shrink-0" />
            At least one project reached the API list cap of {ACTIVITY_LIST_LIMIT} recent activities. Displayed metrics reflect the loaded subset rather than the complete database.
          </div>
        )}
      </div>

      {combinedError && (
        <ErrorState
          title="Unable to load dashboard metrics"
          message={combinedError}
          onRetry={handleRefresh}
        />
      )}

      {!combinedError && isLoading && activities.length === 0 && projects.length === 0 ? (
        <div className="space-y-6">
          <LoadingSkeleton variant="cards" count={4} />
          <LoadingSkeleton variant="cards" count={4} />
          <LoadingSkeleton variant="table" count={5} />
        </div>
      ) : !combinedError ? (
        <>
          {/* Primary KPI Row */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              title="Total AI Activities"
              value={metrics.totalActivities}
              subtitle={`${metrics.completed} completed · ${metrics.draft} draft`}
              icon={ActivityIcon}
              accent="primary"
            />
            <MetricCard
              title="Avg. Verification Coverage"
              value={formatPercentage(metrics.averageCoverage)}
              subtitle="Completion of required checks"
              icon={TrendingUp}
              accent="info"
            />
            <MetricCard
              title="Pending Reviews"
              value={metrics.pendingReview}
              subtitle={`${metrics.inVerification} currently in verification`}
              icon={ClipboardCheck}
              accent="warning"
            />
            <MetricCard
              title="High & Critical Risk"
              value={metrics.highAndCriticalRisk}
              subtitle={`${metrics.highRisk} high · ${metrics.criticalRisk} critical`}
              icon={ShieldAlert}
              accent="danger"
            />
          </div>

          {/* Secondary KPI Row */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <MetricCard
              title="Projects"
              value={metrics.projectCount}
              subtitle={selectedProject ? "Selected scope" : "In active team"}
              icon={FolderKanban}
              accent="muted"
            />
            <MetricCard
              title="In Verification"
              value={metrics.inVerification}
              icon={Clock}
              accent="info"
            />
            <MetricCard
              title="Completed"
              value={metrics.completed}
              icon={CheckCircle2}
              accent="success"
            />
            <MetricCard
              title="Accepted"
              value={metrics.accepted}
              icon={ThumbsUp}
              accent="success"
            />
            <MetricCard
              title="Modified & Accepted"
              value={metrics.modifiedAccepted}
              icon={GitMerge}
              accent="primary"
            />
            <MetricCard
              title="Rejected"
              value={metrics.rejected}
              icon={XCircle}
              accent="danger"
            />
          </div>

          {/* Recharts visualizations */}
          <AnalyticsCharts metrics={metrics} />

          {/* Recent activities table */}
          <Card className="p-0 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Recent AI Activities
                </h2>
                <p className="text-xs text-muted">
                  Latest 8 activities in the selected workspace scope.
                </p>
              </div>
              <Link
                to="/activities"
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                View all activities
                <ArrowRight size={13} />
              </Link>
            </div>

            {metrics.recentActivities.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={ActivityIcon}
                  title="No activities recorded yet"
                  description={
                    projects.length === 0
                      ? "Create a project first, then log AI-assisted development activities."
                      : "Log an AI-assisted activity to populate risk metrics, charts, and verification coverage."
                  }
                  action={
                    projects.length === 0 ? (
                      <Link to="/projects">
                        <Button size="sm">Go to Projects</Button>
                      </Link>
                    ) : canCreateActivity && activeProjects.length > 0 ? (
                      <Link to="/activities/new">
                        <Button size="sm">
                          <Plus size={14} />
                          Log Activity
                        </Button>
                      </Link>
                    ) : null
                  }
                />
              </div>
            ) : (
              <DataTable
                columns={recentColumns}
                data={metrics.recentActivities}
                rowKey={row => getEntityId(row)}
                className="rounded-none border-0"
              />
            )}
          </Card>
        </>
      ) : null}
    </div>
  );
}
