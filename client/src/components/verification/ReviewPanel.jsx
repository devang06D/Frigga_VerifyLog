import { useState } from "react";
import {
  ClipboardCheck,
  ShieldCheck,
  Lock,
  AlertCircle,
  CheckCircle2,
  XCircle
} from "lucide-react";
import toast from "react-hot-toast";

import Card from "../ui/Card";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import Textarea from "../ui/Textarea";
import { verificationApi } from "../../api/verification.api";
import { REVIEW_DECISION_OPTIONS } from "../../config/constants";
import { getApiErrorDetails } from "../../utils/apiError";
import {
  getDisplayName,
  formatDateTime,
  isActivityCreator,
  canReviewActivity
} from "../../utils/format";
import { cn } from "../../utils/cn";

export default function ReviewPanel({
  activity,
  user,
  role,
  teamId,
  projectId,
  activityId,
  isProjectArchived = false,
  onReviewed
}) {
  const [outcome, setOutcome] = useState("accepted");
  const [comments, setComments] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [blockers, setBlockers] = useState([]);

  const isCreator = isActivityCreator(activity, user);
  const isPendingReview = activity?.status === "pending_review";
  const isCompleted = activity?.status === "completed";
  const eligibleReviewer = !isProjectArchived && canReviewActivity(activity, user, role);
  const hasManualChanges = Boolean(activity?.manualChanges?.trim());

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmed = comments.trim();

    if (trimmed.length < 10) {
      setErrorMessage("Review comments must contain at least 10 characters.");
      setBlockers([]);
      return;
    }

    setSubmitting(true);
    setErrorMessage("");
    setBlockers([]);

    try {
      await verificationApi.reviewActivity(teamId, projectId, activityId, {
        outcome,
        comments: trimmed
      });
      toast.success("Independent review decision recorded");
      setComments("");
      await onReviewed?.();
    } catch (err) {
      const details = getApiErrorDetails(err);
      setErrorMessage(details.message);
      if (Array.isArray(details.details?.blockers)) {
        setBlockers(details.details.blockers);
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Completed review summary
  if (isCompleted) {
    const reviewerName = getDisplayName(activity.review?.reviewer, "Independent reviewer");
    return (
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div className="flex items-center gap-2.5">
            <div
              className={
                activity.outcome === "rejected"
                  ? "rounded-lg bg-danger/10 p-2 text-danger"
                  : "rounded-lg bg-success/10 p-2 text-success"
              }
            >
              {activity.outcome === "rejected" ? (
                <XCircle size={18} />
              ) : (
                <CheckCircle2 size={18} />
              )}
            </div>
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Independent Review Completed
              </h2>
              <p className="text-xs text-muted">
                Reviewed by {reviewerName} · {formatDateTime(activity.review?.reviewedAt || activity.completedAt)}
              </p>
            </div>
          </div>
          <Badge value={activity.outcome} />
        </div>

        {activity.review?.comments && (
          <div className="rounded-lg border border-border bg-background p-4">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">
              Review comments
            </p>
            <p className="whitespace-pre-wrap break-words text-sm text-foreground">
              {activity.review.comments}
            </p>
          </div>
        )}
      </Card>
    );
  }

  // Not yet submitted
  if (!isPendingReview) {
    return (
      <Card className="space-y-2">
        <div className="flex items-center gap-2 text-foreground">
          <ClipboardCheck size={17} className="text-muted" />
          <h2 className="text-sm font-semibold">Independent Review</h2>
        </div>
        <p className="text-xs text-muted">
          This activity has not been submitted for review yet. Once all mandatory non-review checks and evidence are submitted, an authorized reviewer or owner (not the creator) can record the final decision here.
        </p>
      </Card>
    );
  }

  // Pending review but current user cannot review
  if (!eligibleReviewer) {
    return (
      <Card className="space-y-3 border-warning/30 bg-warning/5">
        <div className="flex items-center gap-2 text-warning">
          <Lock size={17} />
          <h2 className="text-sm font-semibold">
            Awaiting Independent Review
          </h2>
        </div>
        <p className="text-xs leading-relaxed text-muted">
          {isProjectArchived
            ? "This project is archived and read-only. Restore the project to record a review decision."
            : isCreator
              ? "Self-review is blocked. Because you created this activity, another team reviewer or owner must independently review and approve or reject it."
              : "Your current role does not include review permissions. Only a team Owner or Reviewer can record review decisions."}
        </p>
      </Card>
    );
  }

  // Active review form for eligible reviewer/owner
  return (
    <Card className="space-y-5 border-primary/30">
      <div className="flex items-center gap-2.5 border-b border-border pb-3">
        <div className="rounded-lg bg-primary/10 p-2 text-primary">
          <ShieldCheck size={18} />
        </div>
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Record Independent Review Decision
          </h2>
          <p className="text-xs text-muted">
            Decisions are validated by the backend approval gate before completion.
          </p>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger/10 p-3.5 text-sm text-danger"
        >
          <div className="flex items-start gap-2">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-medium">{errorMessage}</p>
              {blockers.length > 0 && (
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs">
                  {blockers.map((blocker, index) => (
                    <li key={index}>{blocker}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-foreground">
            Review decision
          </legend>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {REVIEW_DECISION_OPTIONS.map(option => {
              const selected = outcome === option.value;
              return (
                <label
                  key={option.value}
                  className={cn(
                    "cursor-pointer rounded-xl border p-3 transition-colors",
                    selected
                      ? option.value === "rejected"
                        ? "border-danger/60 bg-danger/10"
                        : "border-primary/60 bg-primary/10"
                      : "border-border bg-background hover:border-slate-500"
                  )}
                >
                  <input
                    type="radio"
                    name="reviewOutcome"
                    value={option.value}
                    checked={selected}
                    onChange={() => {
                      setOutcome(option.value);
                      setErrorMessage("");
                      setBlockers([]);
                    }}
                    className="sr-only"
                  />
                  <p className="text-sm font-semibold text-foreground">
                    {option.label}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {option.description}
                  </p>
                </label>
              );
            })}
          </div>
        </fieldset>

        {outcome === "modified_accepted" && !hasManualChanges && (
          <div className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs text-warning">
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            The creator has not documented manual changes on this activity. The backend approval gate will block &quot;Modified and accepted&quot; unless manual changes are recorded.
          </div>
        )}

        <Textarea
          label="Review comments (required)"
          placeholder="Document what you independently inspected, any findings, and the rationale for your decision (minimum 10 characters)..."
          value={comments}
          onChange={e => {
            setComments(e.target.value);
            setErrorMessage("");
          }}
          rows={4}
          maxLength={5000}
          helperText={`${comments.length}/5000 characters · Recorded permanently in the review snapshot.`}
          required
        />

        <div className="flex justify-end">
          <Button
            type="submit"
            variant={outcome === "rejected" ? "danger" : "primary"}
            loading={submitting}
          >
            Submit review decision
          </Button>
        </div>
      </form>
    </Card>
  );
}
