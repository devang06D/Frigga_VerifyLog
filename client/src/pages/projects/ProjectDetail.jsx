import { useState, useEffect, useCallback } from "react";
import { useParams, useSearchParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  Pencil,
  Archive,
  ExternalLink,
  Plus,
  Activity as ActivityIcon,
  RotateCcw,
  FileText
} from "lucide-react";
import toast from "react-hot-toast";

import useWorkspace from "../../hooks/useWorkspace";
import { projectApi } from "../../api/project.api";
import { activityApi } from "../../api/activity.api";
import { teamApi } from "../../api/team.api";
import { githubApi } from "../../api/github.api";
import { reportApi } from "../../api/report.api";
import { hasRolePermission, PERMISSIONS } from "../../config/constants";
import { getApiError, getApiErrorDetails, isCanceledError } from "../../utils/apiError";
import {
  getEntityId,
  formatDate,
  formatCategory,
  formatToolName,
  formatPercentage,
  getSafeExternalUrl,
  buildActivityUrl
} from "../../utils/format";

import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";
import ProgressBar from "../../components/ui/ProgressBar";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import LoadingSkeleton from "../../components/ui/LoadingSkeleton";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import ProjectFormModal from "../../components/project/ProjectFormModal";
import RepositoryCard from "../../components/github/RepositoryCard";
import CommitList from "../../components/github/CommitList";
import CommitDetails from "../../components/github/CommitDetails";
import ReportModal from "../../components/reports/ReportModal";

export default function ProjectDetail() {
  const { projectId } = useParams();
  const [searchParams] = useSearchParams();
  const {
    selectedTeamId,
    currentRole,
    selectProject,
    refreshProjects
  } = useWorkspace();

  const teamId = searchParams.get("teamId") || selectedTeamId;

  const [project, setProject] = useState(null);
  const [scopedRole, setScopedRole] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archiving, setArchiving] = useState(false);

  // GitHub repository & commit browser state
  const [repoConfigured, setRepoConfigured] = useState(false);
  const [repoMeta, setRepoMeta] = useState(null);
  const [repoLoading, setRepoLoading] = useState(false);
  const [repoError, setRepoError] = useState("");
  const [repoErrorCode, setRepoErrorCode] = useState("");

  const [commits, setCommits] = useState([]);
  const [commitsPage, setCommitsPage] = useState(1);
  const [commitsHasMore, setCommitsHasMore] = useState(false);
  const [commitsLoading, setCommitsLoading] = useState(false);
  const [commitsError, setCommitsError] = useState("");

  const [selectedCommitSha, setSelectedCommitSha] = useState("");
  const [selectedCommitDetails, setSelectedCommitDetails] = useState(null);
  const [commitDetailsLoading, setCommitDetailsLoading] = useState(false);
  const [commitDetailsError, setCommitDetailsError] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState("");
  const [reportData, setReportData] = useState({ content: "", filename: "" });

  const effectiveRole = scopedRole || (teamId === selectedTeamId ? currentRole : null);
  const canUpdateProject = hasRolePermission(effectiveRole, PERMISSIONS.PROJECT_UPDATE);
  const canCreateActivity = hasRolePermission(effectiveRole, PERMISSIONS.ACTIVITY_CREATE);

  const loadData = useCallback(async (signal) => {
    if (!teamId || !projectId) {
      setError("Select a team workspace to view this project.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const [projectData, activityData, teamData] = await Promise.all([
        projectApi.getById(teamId, projectId, { signal }),
        activityApi.getAll(teamId, projectId, { signal }),
        teamApi.getById(teamId, { signal }).catch(() => null)
      ]);

      setProject(projectData.project);
      setActivities(activityData.activities || []);
      if (teamData?.myRole) {
        setScopedRole(teamData.myRole);
      }
    } catch (err) {
      if (isCanceledError(err)) return;
      setError(getApiError(err));
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, [teamId, projectId]);

  const loadGithubData = useCallback(async (repoUrl, page = 1, signal) => {
    if (!teamId || !projectId || !repoUrl) {
      setRepoConfigured(false);
      setRepoMeta(null);
      setRepoError("");
      setRepoErrorCode("");
      setCommits([]);
      setCommitsError("");
      return;
    }

    setRepoLoading(true);
    setCommitsLoading(true);
    setRepoError("");
    setRepoErrorCode("");
    setCommitsError("");

    try {
      const repoData = await githubApi.getRepository(teamId, projectId, { signal });
      setRepoConfigured(Boolean(repoData.configured));
      setRepoMeta(repoData.repository || null);
    } catch (err) {
      if (!isCanceledError(err)) {
        const info = getApiErrorDetails(err);
        setRepoError(info.message);
        setRepoErrorCode(err?.response?.data?.code || "");
      }
    } finally {
      if (!signal?.aborted) setRepoLoading(false);
    }

    try {
      const commitData = await githubApi.listCommits(
        teamId,
        projectId,
        { page, perPage: 20 },
        { signal }
      );
      setCommits(commitData.commits || []);
      setCommitsPage(commitData.page || page);
      setCommitsHasMore(Boolean(commitData.hasMore));
    } catch (err) {
      if (!isCanceledError(err)) {
        setCommitsError(getApiError(err));
      }
    } finally {
      if (!signal?.aborted) setCommitsLoading(false);
    }
  }, [teamId, projectId]);

  const loadCommitDetails = async (commit) => {
    setSelectedCommitSha(commit.sha);
    setSelectedCommitDetails(null);
    setCommitDetailsError("");
    setCommitDetailsLoading(true);
    try {
      const data = await githubApi.getCommit(teamId, projectId, commit.sha);
      setSelectedCommitDetails(data.commit);
    } catch (err) {
      setCommitDetailsError(getApiError(err));
    } finally {
      setCommitDetailsLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (!controller.signal.aborted) {
        loadData(controller.signal);
      }
    });
    return () => controller.abort();
  }, [loadData]);

  useEffect(() => {
    if (!project?.repositoryUrl) return;
    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (!controller.signal.aborted) {
        loadGithubData(project.repositoryUrl, 1, controller.signal);
      }
    });
    return () => controller.abort();
  }, [project?.repositoryUrl, loadGithubData]);

  const handleOpenReport = async () => {
    setReportOpen(true);
    setReportLoading(true);
    setReportError("");
    setReportData({ content: "", filename: "" });
    try {
      const data = await reportApi.getProjectReport(teamId, projectId);
      setReportData(data);
    } catch (err) {
      setReportError(getApiError(err));
    } finally {
      setReportLoading(false);
    }
  };

  const handleStatusToggle = async () => {
    if (!project) return;
    const nextStatus = project.status === "archived" ? "active" : "archived";
    setArchiving(true);
    try {
      const data = await projectApi.update(teamId, projectId, { status: nextStatus });
      setProject(data.project);
      toast.success(
        nextStatus === "archived" ? "Project archived" : "Project restored to active"
      );
      setArchiveOpen(false);
      refreshProjects(teamId);
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setArchiving(false);
    }
  };

  if (loading) return <LoadingSkeleton variant="detail" />;

  if (error) {
    return (
      <div className="space-y-4">
        <Link to="/projects" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
          <ArrowLeft size={15} />
          Back to Projects
        </Link>
        <ErrorState title="Unable to load project" message={error} onRetry={() => loadData()} />
      </div>
    );
  }

  if (!project) return null;

  const isArchived = project.status === "archived";
  const repoUrl = getSafeExternalUrl(project.repositoryUrl);

  return (
    <div>
      <Link
        to="/projects"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-foreground"
      >
        <ArrowLeft size={15} />
        Back to Projects
      </Link>

      <PageHeader
        title={project.name}
        badge={<Badge value={project.status} />}
        description={project.description || "No project description provided."}
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={handleOpenReport}>
              <FileText size={14} />
              Export Report
            </Button>
            {canUpdateProject && !isArchived && (
              <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)}>
                <Pencil size={14} />
                Edit Project
              </Button>
            )}
            {canUpdateProject && (
              <Button
                variant={isArchived ? "secondary" : "danger"}
                size="sm"
                onClick={() => setArchiveOpen(true)}
              >
                {isArchived ? <RotateCcw size={14} /> : <Archive size={14} />}
                {isArchived ? "Restore" : "Archive"}
              </Button>
            )}
            {canCreateActivity && !isArchived && (
              <Link
                to={`/activities/new?teamId=${teamId}&projectId=${projectId}`}
                onClick={() => selectProject(projectId)}
              >
                <Button size="sm">
                  <Plus size={14} />
                  Log Activity
                </Button>
              </Link>
            )}
          </>
        }
      />

      {isArchived && (
        <div
          role="status"
          className="mb-6 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning"
        >
          This project is archived and read-only. Restore the project to create, edit, verify, or review activities.
        </div>
      )}

      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <Card>
          <p className="text-xs font-medium uppercase tracking-wide text-muted">
            Repository URL
          </p>
          {repoUrl ? (
            <a
              href={repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex max-w-full items-center gap-1.5 text-sm font-medium text-primary hover:underline"
            >
              <ExternalLink size={14} className="shrink-0" />
              <span className="truncate">{repoUrl}</span>
            </a>
          ) : (
            <p className="mt-2 text-sm text-muted">Not configured</p>
          )}
        </Card>

        <Card>
          <p className="text-xs font-medium uppercase tracking-wide text-muted">
            AI Activities
          </p>
          <p className="mt-2 text-2xl font-bold text-foreground">
            {activities.length}
          </p>
          <p className="mt-0.5 text-xs text-muted">
            Active (non-archived) records
          </p>
        </Card>

        <Card>
          <p className="text-xs font-medium uppercase tracking-wide text-muted">
            Created
          </p>
          <p className="mt-2 text-sm font-semibold text-foreground">
            {formatDate(project.createdAt)}
          </p>
          <p className="mt-0.5 text-xs text-muted">
            Updated {formatDate(project.updatedAt)}
          </p>
        </Card>
      </div>

      {/* GitHub Repository & Commits */}
      <div className="mb-6 space-y-4">
        <RepositoryCard
          repositoryUrl={project.repositoryUrl}
          configured={repoConfigured}
          repository={repoMeta}
          loading={repoLoading}
          error={repoError}
          errorCode={repoErrorCode}
          onRefresh={() => loadGithubData(project.repositoryUrl, commitsPage)}
        />

        {project.repositoryUrl && (
          <Card className="space-y-4">
            <div className="border-b border-border pb-3">
              <h2 className="text-base font-semibold text-foreground">
                Recent Repository Commits
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Select a commit to inspect changed files and metadata.
              </p>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              <CommitList
                commits={commits}
                selectedSha={selectedCommitSha}
                onSelect={loadCommitDetails}
                loading={commitsLoading}
                error={commitsError}
                page={commitsPage}
                hasMore={commitsHasMore}
                onPageChange={(nextPage) => loadGithubData(project.repositoryUrl, nextPage)}
              />

              <div>
                {!selectedCommitSha ? (
                  <div className="rounded-xl border border-dashed border-border bg-background/40 p-6 text-center text-xs text-muted">
                    Click any commit on the left to inspect changed files, additions, and deletions.
                  </div>
                ) : (
                  <CommitDetails
                    commit={selectedCommitDetails}
                    loading={commitDetailsLoading}
                    error={commitDetailsError}
                  />
                )}
              </div>
            </div>
          </Card>
        )}
      </div>

      <Card className="p-0 overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="text-sm font-semibold text-foreground">
            Project AI Activities
          </h2>
          <Link
            to="/activities"
            onClick={() => selectProject(projectId)}
            className="text-xs font-medium text-primary hover:underline"
          >
            Open in Activities view
          </Link>
        </div>

        {activities.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={ActivityIcon}
              title="No AI activities recorded yet"
              description="Log your first AI-assisted development activity to generate a risk-based verification checklist."
              action={
                canCreateActivity && !isArchived ? (
                  <Link to={`/activities/new?teamId=${teamId}&projectId=${projectId}`}>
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
          <div className="divide-y divide-border/70">
            {activities.map(activity => {
              const activityId = getEntityId(activity);
              return (
                <Link
                  key={activityId}
                  to={buildActivityUrl(teamId, projectId, activityId)}
                  className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-surface-hover/60 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {activity.title}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {formatToolName(activity)} · {formatCategory(activity.category)} · {formatDate(activity.createdAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 sm:shrink-0">
                    <Badge value={activity.riskAssessment?.riskLevel} />
                    <div className="w-28">
                      <div className="mb-1 flex justify-between text-[11px] text-muted">
                        <span>Coverage</span>
                        <span className="font-semibold text-foreground">
                          {formatPercentage(activity.coverage)}
                        </span>
                      </div>
                      <ProgressBar value={activity.coverage} size="sm" />
                    </div>
                    <Badge value={activity.status} />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </Card>

      <ProjectFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        teamId={teamId}
        project={project}
        onSaved={(updated) => {
          setProject(updated);
          refreshProjects(teamId);
        }}
      />

      <ConfirmDialog
        open={archiveOpen}
        onClose={() => setArchiveOpen(false)}
        onConfirm={handleStatusToggle}
        loading={archiving}
        variant={isArchived ? "primary" : "danger"}
        title={isArchived ? "Restore project" : "Archive project"}
        message={
          isArchived
            ? `Restore "${project.name}" to active status? Team members will be able to log and verify activities again.`
            : `Archive "${project.name}"? While archived, the project and its activities become read-only and cannot be modified or reviewed.`
        }
        confirmLabel={isArchived ? "Restore project" : "Archive project"}
      />

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Project Verification Report"
        filename={reportData.filename}
        content={reportData.content}
        loading={reportLoading}
        error={reportError}
      />
    </div>
  );
}
