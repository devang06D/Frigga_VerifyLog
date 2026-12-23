import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Activity as ActivityIcon,
  Plus,
  RefreshCw,
  FolderKanban,
  Info
} from "lucide-react";
import toast from "react-hot-toast";

import useWorkspace from "../../hooks/useWorkspace";
import useScopedActivities from "../../hooks/useScopedActivities";
import { activityApi } from "../../api/activity.api";
import {
  AI_TOOLS,
  RISK_LEVELS,
  ACTIVITY_STATUS_OPTIONS,
  ACTIVITY_OUTCOME_OPTIONS,
  ACTIVITY_LIST_LIMIT,
  hasRolePermission,
  PERMISSIONS
} from "../../config/constants";
import { getApiError } from "../../utils/apiError";
import { getEntityId } from "../../utils/format";

import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Select from "../../components/ui/Select";
import SearchInput from "../../components/ui/SearchInput";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import LoadingSkeleton from "../../components/ui/LoadingSkeleton";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import ActivityTable from "../../components/activity/ActivityTable";

export default function Activities() {
  const {
    selectedTeam,
    selectedTeamId,
    projects,
    selectedProjectId,
    currentRole,
    loadingTeams,
    loadingProjects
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

  const [search, setSearch] = useState("");
  const [riskFilter, setRiskFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [toolFilter, setToolFilter] = useState("");
  const [outcomeFilter, setOutcomeFilter] = useState("");
  const [sortBy, setSortBy] = useState("created_desc");

  const [activityToArchive, setActivityToArchive] = useState(null);
  const [archiving, setArchiving] = useState(false);

  const canCreate = hasRolePermission(currentRole, PERMISSIONS.ACTIVITY_CREATE);
  const activeProjects = projects.filter(p => p.status === "active");

  const filteredActivities = useMemo(() => {
    const query = search.trim().toLowerCase();

    const filtered = activities.filter(activity => {
      if (query && !activity.title?.toLowerCase().includes(query)) return false;
      if (riskFilter && activity.riskAssessment?.riskLevel !== riskFilter) return false;
      if (statusFilter && activity.status !== statusFilter) return false;
      if (toolFilter && activity.aiTool !== toolFilter) return false;
      if (outcomeFilter && activity.outcome !== outcomeFilter) return false;
      return true;
    });

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case "created_asc":
          return new Date(a.createdAt) - new Date(b.createdAt);
        case "coverage_desc":
          return (Number(b.coverage) || 0) - (Number(a.coverage) || 0);
        case "coverage_asc":
          return (Number(a.coverage) || 0) - (Number(b.coverage) || 0);
        default:
          return new Date(b.createdAt) - new Date(a.createdAt);
      }
    });
  }, [activities, search, riskFilter, statusFilter, toolFilter, outcomeFilter, sortBy]);

  const hasFilters = Boolean(
    search || riskFilter || statusFilter || toolFilter || outcomeFilter
  );

  const resetFilters = () => {
    setSearch("");
    setRiskFilter("");
    setStatusFilter("");
    setToolFilter("");
    setOutcomeFilter("");
    setSortBy("created_desc");
  };

  const handleConfirmArchive = async () => {
    if (!activityToArchive) return;
    const teamId = activityToArchive._teamId || selectedTeamId;
    const projectId = activityToArchive._projectId || getEntityId(activityToArchive.project);
    const activityId = getEntityId(activityToArchive);

    setArchiving(true);
    try {
      await activityApi.archive(teamId, projectId, activityId);
      toast.success("Activity archived");
      setActivityToArchive(null);
      refresh();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setArchiving(false);
    }
  };

  if (!loadingTeams && !loadingProjects && projects.length === 0) {
    return (
      <div>
        <PageHeader
          title="AI Activities"
          description="Record and verify AI-assisted development activities across your projects."
        />
        <EmptyState
          icon={FolderKanban}
          title="No projects available yet"
          description="Activities belong to a project. Create a project in your active team before logging AI-assisted development work."
          action={
            <Link to="/projects">
              <Button>Go to Projects</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="AI Activities"
        description={
          selectedProjectId
            ? "Filtered to the selected project."
            : selectedTeam
              ? `Showing active (non-archived) AI activities across ${selectedTeam.name}.`
              : "Track AI-assisted contributions, risk classifications, and verification progress."
        }
        actions={
          <>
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
            {canCreate && activeProjects.length > 0 && (
              <Link to="/activities/new">
                <Button size="sm">
                  <Plus size={15} />
                  Log Activity
                </Button>
              </Link>
            )}
          </>
        }
      />

      {isCapped && (
        <div className="mb-5 flex items-center gap-2 rounded-lg border border-info/30 bg-info/10 px-4 py-2.5 text-xs text-info">
          <Info size={14} className="shrink-0" />
          One or more projects reached the API list limit of {ACTIVITY_LIST_LIMIT} recent activities. Older records may not be displayed.
        </div>
      )}

      <Card className="mb-5 space-y-4">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-6">
          <div className="md:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-muted">
              Search title
            </label>
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search activities by title..."
              ariaLabel="Search activities by title"
            />
          </div>

          <Select
            label="Risk"
            value={riskFilter}
            onChange={e => setRiskFilter(e.target.value)}
            placeholder="All risks"
            options={RISK_LEVELS.map(r => ({
              value: r,
              label: r.charAt(0).toUpperCase() + r.slice(1)
            }))}
            className="py-2 text-xs"
            containerClassName="space-y-1.5"
          />

          <Select
            label="Status"
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            placeholder="All statuses"
            options={ACTIVITY_STATUS_OPTIONS}
            className="py-2 text-xs"
            containerClassName="space-y-1.5"
          />

          <Select
            label="AI Tool"
            value={toolFilter}
            onChange={e => setToolFilter(e.target.value)}
            placeholder="All tools"
            options={AI_TOOLS.map(t => ({ value: t, label: t }))}
            className="py-2 text-xs"
            containerClassName="space-y-1.5"
          />

          <Select
            label="Outcome"
            value={outcomeFilter}
            onChange={e => setOutcomeFilter(e.target.value)}
            placeholder="All outcomes"
            options={ACTIVITY_OUTCOME_OPTIONS}
            className="py-2 text-xs"
            containerClassName="space-y-1.5"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
          <p className="text-xs text-muted">
            Showing <span className="font-semibold text-foreground">{filteredActivities.length}</span> of{" "}
            <span className="font-semibold text-foreground">{activities.length}</span> loaded activities
          </p>

          <div className="flex flex-wrap items-center gap-2.5">
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                Clear filters
              </Button>
            )}
            <Select
              aria-label="Sort activities"
              value={sortBy}
              onChange={e => setSortBy(e.target.value)}
              options={[
                { value: "created_desc", label: "Newest first" },
                { value: "created_asc", label: "Oldest first" },
                { value: "coverage_desc", label: "Highest coverage" },
                { value: "coverage_asc", label: "Lowest coverage" }
              ]}
              className="py-1.5 text-xs"
              containerClassName="space-y-0"
            />
          </div>
        </div>
      </Card>

      {error && (
        <ErrorState
          title="Unable to load activities"
          message={error}
          onRetry={refresh}
        />
      )}

      {!error && loading && activities.length === 0 && (
        <LoadingSkeleton variant="table" count={5} />
      )}

      {!error && !loading && (
        <ActivityTable
          activities={filteredActivities}
          showProject={!selectedProjectId}
          onArchive={setActivityToArchive}
          emptyContent={
            <EmptyState
              icon={ActivityIcon}
              title={
                activities.length === 0
                  ? "No AI activities logged yet"
                  : "No activities match your filters"
              }
              description={
                activities.length === 0
                  ? canCreate
                    ? "Log an AI-assisted development activity to automatically classify its risk and generate a dynamic verification checklist."
                    : "Activities created by developers in this workspace will appear here."
                  : "Try clearing or adjusting your search and filter criteria."
              }
              action={
                activities.length === 0 && canCreate && activeProjects.length > 0 ? (
                  <Link to="/activities/new">
                    <Button>
                      <Plus size={15} />
                      Log first activity
                    </Button>
                  </Link>
                ) : hasFilters ? (
                  <Button variant="secondary" onClick={resetFilters}>
                    Clear filters
                  </Button>
                ) : null
              }
            />
          }
        />
      )}

      <ConfirmDialog
        open={Boolean(activityToArchive)}
        onClose={() => setActivityToArchive(null)}
        onConfirm={handleConfirmArchive}
        loading={archiving}
        title="Archive AI activity"
        message={`Archive "${activityToArchive?.title}"? Archived activities are removed from active listings and become read-only. Activities currently pending review cannot be archived.`}
        confirmLabel="Archive activity"
      />
    </div>
  );
}
