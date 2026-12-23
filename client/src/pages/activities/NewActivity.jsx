import { useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { ArrowLeft, FolderKanban, ShieldAlert, GitCommitHorizontal, X } from "lucide-react";
import toast from "react-hot-toast";

import useWorkspace from "../../hooks/useWorkspace";
import { activityApi } from "../../api/activity.api";
import { githubApi } from "../../api/github.api";
import { hasRolePermission, PERMISSIONS } from "../../config/constants";
import { getApiError } from "../../utils/apiError";
import { getEntityId, buildActivityUrl } from "../../utils/format";

import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Select from "../../components/ui/Select";
import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";
import ActivityForm from "../../components/activity/ActivityForm";
import CommitSelector from "../../components/github/CommitSelector";

export default function NewActivity() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const {
    selectedTeamId,
    projects,
    selectedProjectId,
    currentRole,
    selectProject
  } = useWorkspace();

  const activeProjects = projects.filter(p => p.status === "active");
  const teamId = searchParams.get("teamId") || selectedTeamId;

  const [projectId, setProjectId] = useState(
    searchParams.get("projectId") || selectedProjectId || ""
  );
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [commitModalOpen, setCommitModalOpen] = useState(false);
  const [selectedCommit, setSelectedCommit] = useState(null);
  const [importFiles, setImportFiles] = useState(false);

  const effectiveProjectId =
    projectId && activeProjects.some(p => getEntityId(p) === projectId)
      ? projectId
      : (activeProjects[0] ? getEntityId(activeProjects[0]) : "");

  const selectedProjectObj = activeProjects.find(
    p => getEntityId(p) === effectiveProjectId
  );
  const projectHasRepo = Boolean(selectedProjectObj?.repositoryUrl?.trim());

  const canCreate = hasRolePermission(currentRole, PERMISSIONS.ACTIVITY_CREATE);

  if (!canCreate) {
    return (
      <div className="space-y-4">
        <Link to="/activities" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
          <ArrowLeft size={15} />
          Back to AI Activities
        </Link>
        <EmptyState
          icon={ShieldAlert}
          title="Insufficient permissions"
          description="Your current team role does not allow creating AI-assisted activities. Only owners and developers can log new activities."
        />
      </div>
    );
  }

  if (activeProjects.length === 0) {
    return (
      <div className="space-y-4">
        <Link to="/activities" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
          <ArrowLeft size={15} />
          Back to AI Activities
        </Link>
        <EmptyState
          icon={FolderKanban}
          title="No active projects available"
          description="Create or restore an active project before logging a new AI-assisted activity."
          action={
            <Link to="/projects">
              <Button>Go to Projects</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const handleSubmit = async (payload) => {
    if (!teamId || !effectiveProjectId) {
      setServerError("Select a target project before creating an activity.");
      return;
    }

    setSubmitting(true);
    setServerError("");

    try {
      const mergedFiles = importFiles && selectedCommit?.changedFiles?.length
        ? Array.from(
            new Set([
              ...(payload.filesTouched || []),
              ...selectedCommit.changedFiles.map(file => file.filename)
            ])
          ).slice(0, 100)
        : payload.filesTouched;

      const data = await activityApi.create(teamId, effectiveProjectId, {
        ...payload,
        filesTouched: mergedFiles
      });
      const created = data.activity;
      const createdId = getEntityId(created);

      if (selectedCommit?.sha && createdId) {
        try {
          await githubApi.linkCommit(teamId, effectiveProjectId, createdId, {
            sha: selectedCommit.sha,
            syncFiles: false
          });
        } catch (linkErr) {
          toast.error(
            `Activity created, but failed to link GitHub commit: ${getApiError(linkErr)}`
          );
        }
      }

      const riskLevel = created?.riskAssessment?.riskLevel || "assessed";
      toast.success(
        `Activity logged — server classified risk as ${riskLevel.toUpperCase()}`
      );
      selectProject(effectiveProjectId);
      navigate(buildActivityUrl(teamId, effectiveProjectId, createdId), {
        replace: true
      });
    } catch (err) {
      setServerError(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <Link
        to="/activities"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground"
      >
        <ArrowLeft size={15} />
        Back to AI Activities
      </Link>

      <PageHeader
        title="Log AI Activity"
        description="Record an AI-assisted contribution. VerifyLog will automatically classify risk and generate the required verification checklist."
      />

      <Card className="mb-6 space-y-4">
        <Select
          label="Target project"
          value={effectiveProjectId}
          onChange={e => {
            setProjectId(e.target.value);
            setSelectedCommit(null);
            setImportFiles(false);
          }}
          options={activeProjects.map(project => ({
            value: getEntityId(project),
            label: project.name
          }))}
          helperText="Only active (non-archived) projects accept new activities."
          required
        />

        {projectHasRepo && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-background px-3.5 py-3">
            <div className="min-w-0 text-xs">
              {selectedCommit ? (
                <div className="flex flex-wrap items-center gap-2">
                  <GitCommitHorizontal size={14} className="text-primary" />
                  <span className="font-mono font-semibold text-primary">
                    {selectedCommit.sha.slice(0, 7)}
                  </span>
                  <span className="truncate text-foreground">
                    {selectedCommit.title || selectedCommit.message?.split("\n")[0]}
                  </span>
                  {importFiles && (
                    <span className="rounded bg-info/10 px-1.5 py-0.5 text-[10px] text-info">
                      +{selectedCommit.changedFiles?.length || 0} files will be merged
                    </span>
                  )}
                </div>
              ) : (
                <p className="text-muted">
                  Optional: associate a commit from the project&apos;s public GitHub repository after creation.
                </p>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {selectedCommit && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCommit(null);
                    setImportFiles(false);
                  }}
                  aria-label="Clear selected commit"
                  className="rounded p-1 text-muted hover:bg-surface hover:text-foreground"
                >
                  <X size={14} />
                </button>
              )}
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setCommitModalOpen(true)}
              >
                <GitCommitHorizontal size={14} />
                {selectedCommit ? "Change commit" : "Select GitHub commit"}
              </Button>
            </div>
          </div>
        )}
      </Card>

      <ActivityForm
        submitting={submitting}
        serverError={serverError}
        onSubmit={handleSubmit}
        onCancel={() => navigate("/activities")}
        submitLabel="Create activity & classify risk"
      />

      <CommitSelector
        open={commitModalOpen}
        onClose={() => setCommitModalOpen(false)}
        teamId={teamId}
        projectId={effectiveProjectId}
        allowSyncFiles
        confirmLabel="Use commit"
        onConfirm={(commitDetails, { syncFiles }) => {
          setSelectedCommit(commitDetails);
          setImportFiles(Boolean(syncFiles));
          setCommitModalOpen(false);
        }}
      />
    </div>
  );
}
