import { useState, useEffect, useCallback } from "react";
import { useParams, useSearchParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  Pencil,
  Archive,
  FileCode,
  RefreshCw,
  User,
  Calendar,
  Bot,
  FileText
} from "lucide-react";
import toast from "react-hot-toast";

import useAuth from "../../hooks/useAuth";
import useWorkspace from "../../hooks/useWorkspace";
import { activityApi } from "../../api/activity.api";
import { verificationApi } from "../../api/verification.api";
import { auditApi } from "../../api/audit.api";
import { projectApi } from "../../api/project.api";
import { teamApi } from "../../api/team.api";
import { githubApi } from "../../api/github.api";
import { reportApi } from "../../api/report.api";
import { getApiError, getApiErrorDetails, isCanceledError } from "../../utils/apiError";
import {
  getEntityId,
  getDisplayName,
  formatCategory,
  formatToolName,
  formatDateTime,
  buildActivityUrl,
  buildProjectUrl,
  canEditActivity,
  canArchiveActivity,
  isActivityCreator
} from "../../utils/format";

import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";
import LoadingSkeleton from "../../components/ui/LoadingSkeleton";
import ErrorState from "../../components/ui/ErrorState";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import RiskAssessmentCard from "../../components/verification/RiskAssessmentCard";
import VerificationProgress from "../../components/verification/VerificationProgress";
import VerificationChecklist from "../../components/verification/VerificationChecklist";
import ReviewPanel from "../../components/verification/ReviewPanel";
import AiRecommendationsPanel from "../../components/verification/AiRecommendationsPanel";
import CommitReferenceCard from "../../components/github/CommitReferenceCard";
import CommitSelector from "../../components/github/CommitSelector";
import AuditTimeline from "../../components/audit/AuditTimeline";
import ReportModal from "../../components/reports/ReportModal";

export default function ActivityDetail() {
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
  const [auditLogs, setAuditLogs] = useState([]);

  const [loading, setLoading] = useState(true);
  const [loadingAudit, setLoadingAudit] = useState(false);
  const [error, setError] = useState("");
  const [auditError, setAuditError] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitBlockers, setSubmitBlockers] = useState([]);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [commitSelectorOpen, setCommitSelectorOpen] = useState(false);
  const [linkingCommit, setLinkingCommit] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState("");
  const [reportData, setReportData] = useState({ content: "", filename: "" });

  const loadAll = useCallback(async (signal) => {
    if (!teamId || !projectId || !activityId) {
      setError("Team or project context is missing. Open this activity from the Activities or Review Queue page.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadingAudit(true);
    setError("");
    setAuditError("");

    try {
      const [activityData, projectData, teamData] = await Promise.all([
        activityApi.getById(teamId, projectId, activityId, { signal }),
        projectApi.getById(teamId, projectId, { signal }).catch(() => null),
        teamApi.getById(teamId, { signal }).catch(() => null)
      ]);

      setActivity(activityData.activity);
      if (projectData?.project) {
        setProject(projectData.project);
      }
      if (teamData?.myRole) {
        setScopedRole(teamData.myRole);
      }

      try {
        const auditData = await auditApi.getActivityLogs(teamId, projectId, activityId, { signal });
        setAuditLogs(auditData.logs || []);
      } catch (auditErr) {
        if (!isCanceledError(auditErr)) {
          setAuditError(getApiError(auditErr));
        }
      }
    } catch (err) {
      if (isCanceledError(err)) return;
      setError(getApiError(err));
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
        setLoadingAudit(false);
      }
    }
  }, [teamId, projectId, activityId]);

  useEffect(() => {
    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (!controller.signal.aborted) {
        loadAll(controller.signal);
      }
    });
    return () => controller.abort();
  }, [loadAll]);

  const handleSubmitForReview = async () => {
    setSubmitting(true);
    setSubmitBlockers([]);
    try {
      await verificationApi.submitForReview(teamId, projectId, activityId);
      toast.success("Activity submitted for independent review");
      await loadAll();
    } catch (err) {
      const details = getApiErrorDetails(err);
      toast.error(details.message);
      if (Array.isArray(details.details?.blockers)) {
        setSubmitBlockers(details.details.blockers);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleArchive = async () => {
    setArchiving(true);
    try {
      await activityApi.archive(teamId, projectId, activityId);
      toast.success("Activity archived");
      setArchiveOpen(false);
      navigate("/activities", { replace: true });
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setArchiving(false);
    }
  };

  const handleOpenReport = async () => {
    setReportOpen(true);
    setReportLoading(true);
    setReportError("");
    setReportData({ content: "", filename: "" });
    try {
      const data = await reportApi.getActivityReport(teamId, projectId, activityId);
      setReportData(data);
    } catch (err) {
      setReportError(getApiError(err));
    } finally {
      setReportLoading(false);
    }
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
      await loadAll();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setLinkingCommit(false);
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
        <ErrorState title="Unable to load activity" message={error} onRetry={() => loadAll()} />
      </div>
    );
  }

  if (!activity) return null;

  const effectiveRole = scopedRole || (teamId === selectedTeamId ? currentRole : null);
  const isProjectArchived = project?.status === "archived";
  const isCreator = isActivityCreator(activity, user);
  const isEditableStatus = ["draft", "in_verification"].includes(activity.status);
  const canEdit = !isProjectArchived && canEditActivity(activity, user, effectiveRole);
  const canArchive = !isProjectArchived && canArchiveActivity(activity, user, effectiveRole);
  const canEditChecks = !isProjectArchived && !activity.archived && isCreator && isEditableStatus;
  const canSubmit = canEditChecks;

  const filesTouched = Array.isArray(activity.filesTouched) ? activity.filesTouched : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/activities"
          className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-foreground"
        >
          <ArrowLeft size={15} />
          Back to AI Activities
        </Link>
        {project && (
          <Link
            to={buildProjectUrl(teamId, getEntityId(project))}
            className="text-xs font-medium text-primary hover:underline"
          >
            Project: {project.name}
          </Link>
        )}
      </div>

      <PageHeader
        title={activity.title}
        badge={
          <div className="flex flex-wrap items-center gap-2">
            <Badge value={activity.riskAssessment?.riskLevel} />
            <Badge value={activity.status} />
            <Badge value={activity.outcome} />
            {activity.archived && <Badge value="archived" />}
          </div>
        }
        description={
          <span className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
            <span className="inline-flex items-center gap-1">
              <Bot size={13} />
              {formatToolName(activity)}
            </span>
            <span className="inline-flex items-center gap-1">
              <User size={13} />
              Created by {getDisplayName(activity.createdBy)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar size={13} />
              {formatDateTime(activity.createdAt)}
            </span>
            <span>Category: {formatCategory(activity.category)}</span>
          </span>
        }
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => loadAll()}>
              <RefreshCw size={14} />
              Refresh
            </Button>
            <Button variant="secondary" size="sm" onClick={handleOpenReport}>
              <FileText size={14} />
              Export Report
            </Button>
            {canEdit && (
              <Link to={buildActivityUrl(teamId, projectId, activityId, "/edit")}>
                <Button variant="secondary" size="sm">
                  <Pencil size={14} />
                  Edit
                </Button>
              </Link>
            )}
            {canArchive && (
              <Button variant="danger" size="sm" onClick={() => setArchiveOpen(true)}>
                <Archive size={14} />
                Archive
              </Button>
            )}
          </>
        }
        className="mb-0"
      />

      {(activity.archived || isProjectArchived) && (
        <div
          role="status"
          className="rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning"
        >
          {isProjectArchived
            ? "The parent project is archived. This activity is read-only until the project is restored."
            : "This activity is archived and read-only."}
        </div>
      )}

      {/* Main grid */}
      <div className="grid gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          {/* AI Contribution Details */}
          <Card className="space-y-5">
            <h2 className="border-b border-border pb-3 text-base font-semibold text-foreground">
              Activity Details & Modifications
            </h2>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
                Prompt Summary
              </h3>
              <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
                {activity.promptSummary}
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
                AI-Generated Contribution
              </h3>
              <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
                {activity.aiContribution || "No AI contribution description provided."}
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
                Manual Changes Applied
              </h3>
              <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
                {activity.manualChanges || "No manual modifications documented."}
              </p>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
                Files Touched ({filesTouched.length})
              </h3>
              {filesTouched.length === 0 ? (
                <p className="text-sm text-muted">No file paths recorded.</p>
              ) : (
                <ul className="flex flex-wrap gap-2">
                  {filesTouched.map((file, index) => (
                    <li
                      key={`${file}-${index}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1 font-mono text-xs text-foreground"
                    >
                      <FileCode size={12} className="shrink-0 text-primary" />
                      <span className="break-all">{file}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>

          {/* Risk Assessment */}
          <RiskAssessmentCard riskAssessment={activity.riskAssessment} />

          {/* GitHub Commit Traceability */}
          <CommitReferenceCard
            commit={activity.githubCommit}
            projectHasRepo={Boolean(project?.repositoryUrl)}
            canLink={canEditChecks}
            onOpenSelector={() => setCommitSelectorOpen(true)}
          />

          {/* Gemini AI Verification Assistant */}
          <AiRecommendationsPanel
            teamId={teamId}
            projectId={projectId}
            activityId={activityId}
            refreshKey={`${activity.updatedAt || ""}-${activity.githubCommit?.sha || ""}`}
          />

          {/* Verification Progress + Submit button */}
          <VerificationProgress
            activity={activity}
            canSubmit={canSubmit}
            submitting={submitting}
            submitBlockers={submitBlockers}
            onSubmitForReview={handleSubmitForReview}
          />

          {/* Interactive Checklist */}
          <VerificationChecklist
            checklist={activity.verification?.checklist || []}
            canEditChecks={canEditChecks}
            teamId={teamId}
            projectId={projectId}
            activityId={activityId}
            onUpdated={loadAll}
          />

          {/* Independent Review Panel */}
          <ReviewPanel
            activity={activity}
            user={user}
            role={effectiveRole}
            teamId={teamId}
            projectId={projectId}
            activityId={activityId}
            isProjectArchived={isProjectArchived}
            onReviewed={loadAll}
          />
        </div>

        {/* Right rail: Audit timeline + Lifecycle timestamps */}
        <div className="space-y-6 xl:col-span-4">
          <Card className="space-y-3">
            <h2 className="border-b border-border pb-2.5 text-sm font-semibold text-foreground">
              Lifecycle Timestamps
            </h2>
            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Created</dt>
                <dd className="text-right font-medium text-foreground">
                  {formatDateTime(activity.createdAt)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Last updated</dt>
                <dd className="text-right font-medium text-foreground">
                  {formatDateTime(activity.updatedAt)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Submitted for review</dt>
                <dd className="text-right font-medium text-foreground">
                  {activity.submittedAt ? formatDateTime(activity.submittedAt) : "Not submitted"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Completed</dt>
                <dd className="text-right font-medium text-foreground">
                  {activity.completedAt ? formatDateTime(activity.completedAt) : "Pending"}
                </dd>
              </div>
            </dl>
          </Card>

          <AuditTimeline
            logs={auditLogs}
            loading={loadingAudit}
            error={auditError}
          />
        </div>
      </div>

      <ConfirmDialog
        open={archiveOpen}
        onClose={() => setArchiveOpen(false)}
        onConfirm={handleArchive}
        loading={archiving}
        title="Archive AI activity"
        message={`Archive "${activity.title}"? Archived activities become read-only and are removed from active project listings.`}
        confirmLabel="Archive activity"
      />

      <CommitSelector
        open={commitSelectorOpen}
        onClose={() => setCommitSelectorOpen(false)}
        teamId={teamId}
        projectId={projectId}
        allowSyncFiles
        hasVerificationProgress={Number(activity.coverage) > 0 || activity.status === "in_verification"}
        confirmLabel="Link commit"
        submitting={linkingCommit}
        onConfirm={handleLinkCommit}
      />

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Activity Verification Report"
        filename={reportData.filename}
        content={reportData.content}
        loading={reportLoading}
        error={reportError}
      />
    </div>
  );
}
