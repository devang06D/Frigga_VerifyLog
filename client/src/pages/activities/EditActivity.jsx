import { useState, useEffect, useCallback } from "react";
import { useParams, useSearchParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, ShieldAlert, GitCommitHorizontal } from "lucide-react";
import toast from "react-hot-toast";

import useAuth from "../../hooks/useAuth";
import useWorkspace from "../../hooks/useWorkspace";
import { activityApi } from "../../api/activity.api";
import { teamApi } from "../../api/team.api";
import { projectApi } from "../../api/project.api";
import { githubApi } from "../../api/github.api";
import { getApiError, isCanceledError } from "../../utils/apiError";
import { buildActivityUrl, canEditActivity } from "../../utils/format";

import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import LoadingSkeleton from "../../components/ui/LoadingSkeleton";
import ErrorState from "../../components/ui/ErrorState";
import EmptyState from "../../components/ui/EmptyState";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import ActivityForm from "../../components/activity/ActivityForm";
import CommitSelector from "../../components/github/CommitSelector";

export default function EditActivity() {
  const { activityId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const { user } = useAuth();
  const { selectedTeamId, selectedProjectId, currentRole } = useWorkspace();

  const teamId = searchParams.get("teamId") || selectedTeamId;
  const projectId = searchParams.get("projectId") || selectedProjectId;

  const [activity, setActivity] = useState(null);
  const [project, setProject] = useState(null);
  const [scopedRole, setScopedRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [serverError, setServerError] = useState("");
  const [pendingPayload, setPendingPayload] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [commitSelectorOpen, setCommitSelectorOpen] = useState(false);
  const [linkingCommit, setLinkingCommit] = useState(false);

  const loadActivity = useCallback(async (signal) => {
    if (!teamId || !projectId || !activityId) {
      setError("Project context is missing. Open this activity from the Activities list.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const [data, teamData, projectData] = await Promise.all([
        activityApi.getById(teamId, projectId, activityId, { signal }),
        teamApi.getById(teamId, { signal }).catch(() => null),
        projectApi.getById(teamId, projectId, { signal }).catch(() => null)
      ]);
      setActivity(data.activity);
      if (teamData?.myRole) {
        setScopedRole(teamData.myRole);
      }
      if (projectData?.project) {
        setProject(projectData.project);
      }
    } catch (err) {
      if (isCanceledError(err)) return;
      setError(getApiError(err));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [teamId, projectId, activityId]);

  useEffect(() => {
    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (!controller.signal.aborted) {
        loadActivity(controller.signal);
      }
    });
    return () => controller.abort();
  }, [loadActivity]);

  const handleConfirmSave = async () => {
    if (!pendingPayload) return;
    setSubmitting(true);
    setServerError("");

    try {
      await activityApi.update(teamId, projectId, activityId, pendingPayload);
      toast.success("Activity updated. Risk policy recalculated and verification reset.");
      setPendingPayload(null);
      navigate(buildActivityUrl(teamId, projectId, activityId), { replace: true });
    } catch (err) {
      setServerError(getApiError(err));
      setPendingPayload(null);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSkeleton variant="detail" />;

  if (error) {
    return (
      <div className="space-y-4">
        <Link to="/activities" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
          <ArrowLeft size={15} />
          Back to AI Activities
        </Link>
        <ErrorState title="Unable to load activity" message={error} onRetry={() => loadActivity()} />
      </div>
    );
  }

  if (!activity) return null;

  const effectiveRole = scopedRole || (teamId === selectedTeamId ? currentRole : null);
  const editable = canEditActivity(activity, user, effectiveRole);

  if (!editable) {
    return (
      <div className="space-y-4">
        <Link
          to={buildActivityUrl(teamId, projectId, activityId)}
          className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground"
        >
          <ArrowLeft size={15} />
          Back to Activity Details
        </Link>
        <EmptyState
          icon={ShieldAlert}
          title="This activity cannot be edited"
          description="Only the activity creator can edit an active activity while its status is Draft or In Verification."
        />
      </div>
    );
  }

  const hasProgress = Number(activity.coverage) > 0 || activity.status === "in_verification";

  const handleFormSubmit = (payload) => {
    setPendingPayload(payload);
  };

  const handleLinkCommit = async (commitDetails, { syncFiles }) => {
    setLinkingCommit(true);
    try {
      const data = await githubApi.linkCommit(teamId, projectId, activityId, {
        sha: commitDetails.sha,
        syncFiles
      });
      toast.success(
        data.verificationReset
          ? "Commit linked, files imported, and verification reset"
          : "GitHub commit linked to activity"
      );
      setCommitSelectorOpen(false);
      await loadActivity();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setLinkingCommit(false);
    }
  };

  return (
    <div>
      <Link
        to={buildActivityUrl(teamId, projectId, activityId)}
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground"
      >
        <ArrowLeft size={15} />
        Back to Activity Details
      </Link>

      <PageHeader
        title="Edit AI Activity"
        description={activity.title}
      />

      {project?.repositoryUrl && (
        <Card className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2 text-xs">
            <GitCommitHorizontal size={16} className="shrink-0 text-primary" />
            {activity.githubCommit?.sha ? (
              <span className="truncate text-foreground">
                Linked commit:{" "}
                <span className="font-mono font-semibold text-primary">
                  {activity.githubCommit.sha.slice(0, 7)}
                </span>{" "}
                ({activity.githubCommit.repositoryFullName})
              </span>
            ) : (
              <span className="text-muted">
                No GitHub commit linked yet. You can associate one or import changed files.
              </span>
            )}
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setCommitSelectorOpen(true)}
          >
            {activity.githubCommit?.sha ? "Change commit / import files" : "Link GitHub commit"}
          </Button>
        </Card>
      )}

      <ActivityForm
        key={`${activity.updatedAt || ""}-${activity.githubCommit?.sha || ""}`}
        initialValues={activity}
        isEditing
        submitting={submitting}
        serverError={serverError}
        onSubmit={handleFormSubmit}
        onCancel={() => navigate(buildActivityUrl(teamId, projectId, activityId))}
        submitLabel="Review & save changes"
      />

      <CommitSelector
        open={commitSelectorOpen}
        onClose={() => setCommitSelectorOpen(false)}
        teamId={teamId}
        projectId={projectId}
        allowSyncFiles
        hasVerificationProgress={hasProgress}
        confirmLabel="Link commit"
        submitting={linkingCommit}
        onConfirm={handleLinkCommit}
      />

      <ConfirmDialog
        open={Boolean(pendingPayload)}
        onClose={() => setPendingPayload(null)}
        onConfirm={handleConfirmSave}
        loading={submitting}
        variant="danger"
        title="Confirm edit & verification reset"
        message={
          hasProgress
            ? `This activity currently has ${activity.coverage}% verification coverage. Saving edits will recalculate the risk policy, clear all completed verification checks and evidence, and reset status to Draft.`
            : "Saving edits will recalculate the server-side risk assessment and regenerate the verification checklist. Continue?"
        }
        confirmLabel="Save & reset verification"
      />
    </div>
  );
}
