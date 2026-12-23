import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ClipboardCheck,
  RefreshCw,
  ArrowRight,
  Lock,
  ShieldCheck,
  Info
} from "lucide-react";

import useAuth from "../../hooks/useAuth";
import useWorkspace from "../../hooks/useWorkspace";
import useScopedActivities from "../../hooks/useScopedActivities";
import { ACTIVITY_LIST_LIMIT } from "../../config/constants";
import {
  getEntityId,
  getDisplayName,
  formatToolName,
  formatCategory,
  formatDateTime,
  formatPercentage,
  buildActivityUrl,
  isActivityCreator,
  canReviewActivity
} from "../../utils/format";

import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";
import ProgressBar from "../../components/ui/ProgressBar";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import LoadingSkeleton from "../../components/ui/LoadingSkeleton";

export default function ReviewQueue() {
  const { user } = useAuth();
  const {
    teams,
    selectedTeam,
    selectedTeamId,
    projects,
    selectedProjectId,
    currentRole,
    loadingTeams
  } = useWorkspace();

  const {
    activities,
    loading,
    error,
    isCapped,
    refresh
  } = useScopedActivities({
    teamId: selectedTeamId,
    projects,
    projectId: selectedProjectId
  });

  const pendingActivities = useMemo(() => {
    return activities
      .filter(activity => activity.status === "pending_review")
      .sort((a, b) => new Date(a.submittedAt || a.createdAt) - new Date(b.submittedAt || b.createdAt));
  }, [activities]);

  const completedReviews = useMemo(() => {
    return activities
      .filter(activity => activity.status === "completed")
      .sort((a, b) => new Date(b.completedAt || b.updatedAt) - new Date(a.completedAt || a.updatedAt))
      .slice(0, 6);
  }, [activities]);

  const reviewableCount = pendingActivities.filter(
    activity => activity._projectStatus !== "archived" && canReviewActivity(activity, user, currentRole)
  ).length;

  if (!loadingTeams && teams.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Review Queue"
          description="Independent human review queue."
        />
        <EmptyState
          icon={ClipboardCheck}
          title="No workspace team selected"
          description="Create or join a team workspace before reviewing AI-assisted development activities."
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
        title="Review Queue"
        description={
          selectedProjectId
            ? "Activities awaiting independent review in the selected project."
            : selectedTeam
              ? `Activities awaiting independent review across ${selectedTeam.name}.`
              : "Independent human review queue."
        }
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={refresh}
            loading={loading}
            disabled={!selectedTeamId}
          >
            <RefreshCw size={15} />
            Refresh
          </Button>
        }
      />

      {isCapped && (
        <div className="flex items-center gap-2 rounded-lg border border-info/30 bg-info/10 px-4 py-2.5 text-xs text-info">
          <Info size={14} className="shrink-0" />
          One or more projects reached the API list limit of {ACTIVITY_LIST_LIMIT} recent activities. Older submissions may not be displayed.
        </div>
      )}

      {/* Summary strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-xs font-medium uppercase tracking-wide text-muted">
            Awaiting Review
          </p>
          <p className="mt-2 text-2xl font-bold text-foreground">
            {pendingActivities.length}
          </p>
        </Card>
        <Card>
          <p className="text-xs font-medium uppercase tracking-wide text-muted">
            Eligible for You
          </p>
          <p className="mt-2 text-2xl font-bold text-primary">
            {reviewableCount}
          </p>
          <p className="mt-0.5 text-xs text-muted">
            Excludes your own activities
          </p>
        </Card>
        <Card>
          <p className="text-xs font-medium uppercase tracking-wide text-muted">
            Your Team Role
          </p>
          <div className="mt-2.5">
            {currentRole ? <Badge value={currentRole} /> : <span className="text-sm text-muted">—</span>}
          </div>
        </Card>
      </div>

      {error && (
        <ErrorState
          title="Unable to load review queue"
          message={error}
          onRetry={refresh}
        />
      )}

      {!error && loading && activities.length === 0 && (
        <LoadingSkeleton variant="table" count={4} />
      )}

      {!error && !loading && pendingActivities.length === 0 && (
        <EmptyState
          icon={ClipboardCheck}
          title="Review queue is clear"
          description="No AI-assisted activities are currently awaiting independent review in this scope."
          action={
            <Link to="/activities">
              <Button variant="secondary" size="sm">
                Browse AI Activities
              </Button>
            </Link>
          }
        />
      )}

      {!error && pendingActivities.length > 0 && (
        <div className="space-y-4">
          {pendingActivities.map(activity => {
            const teamId = activity._teamId || selectedTeamId;
            const projectId = activity._projectId || getEntityId(activity.project);
            const activityId = getEntityId(activity);
            const isCreator = isActivityCreator(activity, user);
            const isProjectArchived = activity._projectStatus === "archived";
            const canReview = !isProjectArchived && canReviewActivity(activity, user, currentRole);

            const evidenceItems = (activity.verification?.checklist || []).filter(
              check => check.completed && check.evidence?.trim()
            );

            return (
              <Card key={activityId} className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={buildActivityUrl(teamId, projectId, activityId)}
                        className="text-base font-semibold text-foreground hover:text-primary"
                      >
                        {activity.title}
                      </Link>
                      <Badge value={activity.riskAssessment?.riskLevel} />
                      {isProjectArchived && <Badge value="archived" label="Project archived" />}
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      {activity._projectName ? `${activity._projectName} · ` : ""}
                      {formatToolName(activity)} · {formatCategory(activity.category)} · Created by{" "}
                      <span className="font-medium text-foreground">
                        {getDisplayName(activity.createdBy)}
                      </span>
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Submitted {formatDateTime(activity.submittedAt || activity.updatedAt)}
                    </p>
                  </div>

                  <div className="flex flex-col items-start gap-2 sm:items-end sm:shrink-0">
                    <div className="w-36">
                      <div className="mb-1 flex justify-between text-[11px]">
                        <span className="text-muted">Coverage</span>
                        <span className="font-semibold text-foreground">
                          {formatPercentage(activity.coverage)}
                        </span>
                      </div>
                      <ProgressBar
                        value={activity.coverage}
                        threshold={activity.verification?.minimumCoverage}
                        size="sm"
                      />
                    </div>
                  </div>
                </div>

                {evidenceItems.length > 0 && (
                  <div className="rounded-lg border border-border/70 bg-background p-3">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted">
                      Submitted Evidence ({evidenceItems.length} {evidenceItems.length === 1 ? "check" : "checks"})
                    </p>
                    <ul className="space-y-1.5 text-xs">
                      {evidenceItems.slice(0, 3).map(check => (
                        <li key={check.checkId} className="truncate text-muted">
                          <span className="font-medium text-foreground">{check.label}:</span>{" "}
                          {check.evidence}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
                  {canReview ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                      <ShieldCheck size={14} />
                      Eligible for your independent review
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                      <Lock size={14} />
                      {isProjectArchived
                        ? "Parent project archived (read-only)"
                        : isCreator
                          ? "Self-review blocked (you created this activity)"
                          : "Owner or Reviewer role required"}
                    </span>
                  )}

                  <Link to={buildActivityUrl(teamId, projectId, activityId)}>
                    <Button
                      variant={canReview ? "primary" : "secondary"}
                      size="sm"
                    >
                      {canReview ? "Inspect & Review" : "View Details"}
                      <ArrowRight size={14} />
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Recently completed reviews */}
      {!error && completedReviews.length > 0 && (
        <Card className="p-0 overflow-hidden">
          <div className="border-b border-border px-5 py-4">
            <h2 className="text-sm font-semibold text-foreground">
              Recently Completed Reviews
            </h2>
          </div>
          <div className="divide-y divide-border/70">
            {completedReviews.map(activity => {
              const teamId = activity._teamId || selectedTeamId;
              const projectId = activity._projectId || getEntityId(activity.project);
              const activityId = getEntityId(activity);
              return (
                <Link
                  key={activityId}
                  to={buildActivityUrl(teamId, projectId, activityId)}
                  className="flex flex-col gap-2 px-5 py-3.5 transition-colors hover:bg-surface-hover/60 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {activity.title}
                    </p>
                    <p className="text-xs text-muted">
                      Reviewed by {getDisplayName(activity.review?.reviewer, "Reviewer")} ·{" "}
                      {formatDateTime(activity.completedAt || activity.review?.reviewedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 sm:shrink-0">
                    <Badge value={activity.riskAssessment?.riskLevel} />
                    <Badge value={activity.outcome} />
                  </div>
                </Link>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
