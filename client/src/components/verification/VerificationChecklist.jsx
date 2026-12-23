import { useState } from "react";
import {
  CheckCircle2,
  Circle,
  Lock,
  Save,
  RotateCcw,
  AlertCircle
} from "lucide-react";
import toast from "react-hot-toast";

import Card from "../ui/Card";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import Textarea from "../ui/Textarea";
import { verificationApi } from "../../api/verification.api";
import { getApiError } from "../../utils/apiError";
import { formatDateTime } from "../../utils/format";
import { cn } from "../../utils/cn";

function ChecklistItem({
  check,
  canEditChecks,
  teamId,
  projectId,
  activityId,
  onUpdated
}) {
  const isIndependentReview = check.checkId === "independent_review";
  const canModifyThisCheck = canEditChecks && !isIndependentReview;

  const [evidence, setEvidence] = useState(check.evidence || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [editingEvidence, setEditingEvidence] = useState(false);

  const handleSaveCheck = async (completed) => {
    const trimmed = evidence.trim();
    if (completed && check.evidenceRequired && !trimmed) {
      setError("Supporting evidence is required before marking this check complete.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      await verificationApi.updateCheck(
        teamId,
        projectId,
        activityId,
        check.checkId,
        {
          completed,
          evidence: completed ? trimmed : ""
        }
      );
      toast.success(
        completed
          ? `"${check.label}" marked complete`
          : `"${check.label}" marked incomplete`
      );
      setEditingEvidence(false);
      if (!completed) {
        setEvidence("");
      }
      await onUpdated?.();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className={cn(
        "rounded-xl border p-4 transition-colors",
        check.completed
          ? "border-success/30 bg-success/5"
          : "border-border bg-background"
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="mt-0.5 shrink-0">
            {check.completed ? (
              <CheckCircle2 size={20} className="text-success" />
            ) : isIndependentReview ? (
              <Lock size={19} className="text-warning" />
            ) : (
              <Circle size={20} className="text-muted" />
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold text-foreground">
                {check.label}
              </h3>
              <Badge
                value={check.required ? "required" : "optional"}
                className="px-2 py-0 text-[10px]"
              />
              <span className="rounded-full border border-border bg-surface px-2 py-0.5 text-[10px] font-medium text-muted">
                Weight: {check.weight}%
              </span>
              {check.evidenceRequired && (
                <span className="rounded-full border border-info/25 bg-info/10 px-2 py-0.5 text-[10px] font-medium text-info">
                  Evidence required
                </span>
              )}
            </div>

            {check.description && (
              <p className="mt-1 text-xs text-muted">
                {check.description}
              </p>
            )}
          </div>
        </div>

        <span
          className={cn(
            "shrink-0 self-start rounded-full px-2.5 py-0.5 text-[11px] font-medium",
            check.completed
              ? "bg-success/15 text-success"
              : "bg-slate-500/15 text-slate-300"
          )}
        >
          {check.completed ? "Completed" : "Incomplete"}
        </span>
      </div>

      {/* Existing completion info */}
      {check.completed && check.completedAt && (
        <div className="mt-3 rounded-lg border border-border/70 bg-surface/60 px-3 py-2 text-xs text-muted">
          Completed {formatDateTime(check.completedAt)}
          {check.evidence && !editingEvidence && (
            <p className="mt-1.5 whitespace-pre-wrap break-words text-foreground">
              {check.evidence}
            </p>
          )}
          {check.evidence && (
            <p className="mt-1.5 text-[11px] italic text-muted">
              Note: Recorded evidence is user-supplied and is not automatically validated until reviewed independently.
            </p>
          )}
        </div>
      )}

      {/* Independent review lock notice */}
      {isIndependentReview && !check.completed && (
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-warning/25 bg-warning/5 px-3 py-2 text-xs text-warning">
          <Lock size={13} className="shrink-0" />
          Reserved for an independent reviewer (owner or reviewer other than the creator) after submission.
        </div>
      )}

      {/* Editable evidence & action controls */}
      {canModifyThisCheck && (!check.completed || editingEvidence) && (
        <div className="mt-3 space-y-3 border-t border-border/60 pt-3">
          <Textarea
            label={check.evidenceRequired ? "Supporting evidence (required)" : "Verification notes (optional)"}
            placeholder="Describe test commands executed, results observed, PR links, or synthetic test evidence..."
            value={evidence}
            onChange={e => {
              setEvidence(e.target.value);
              setError("");
            }}
            rows={3}
            maxLength={5000}
            error={error}
          />

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              loading={saving}
              onClick={() => handleSaveCheck(true)}
            >
              <Save size={14} />
              {check.completed ? "Update evidence" : "Mark complete"}
            </Button>

            {editingEvidence && (
              <Button
                variant="secondary"
                size="sm"
                disabled={saving}
                onClick={() => {
                  setEvidence(check.evidence || "");
                  setEditingEvidence(false);
                  setError("");
                }}
              >
                Cancel
              </Button>
            )}
          </div>
        </div>
      )}

      {canModifyThisCheck && check.completed && !editingEvidence && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {error && (
            <p className="flex items-center gap-1.5 text-xs text-danger">
              <AlertCircle size={13} />
              {error}
            </p>
          )}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setEditingEvidence(true)}
            disabled={saving}
          >
            Edit evidence
          </Button>
          <Button
            variant="ghost"
            size="sm"
            loading={saving}
            onClick={() => handleSaveCheck(false)}
          >
            <RotateCcw size={13} />
            Mark incomplete
          </Button>
        </div>
      )}
    </div>
  );
}

export default function VerificationChecklist({
  checklist = [],
  canEditChecks,
  teamId,
  projectId,
  activityId,
  onUpdated
}) {
  return (
    <Card className="space-y-4">
      <div className="border-b border-border pb-3">
        <h2 className="text-base font-semibold text-foreground">
          Dynamic Verification Checklist
        </h2>
        <p className="mt-1 text-xs text-muted">
          Generated from the server risk policy. Coverage updates only after backend confirmation.
        </p>
      </div>

      <div className="space-y-3">
        {checklist.map(check => (
          <ChecklistItem
            key={`${check.checkId}-${check.completed}-${check.completedAt || ""}`}
            check={check}
            canEditChecks={canEditChecks}
            teamId={teamId}
            projectId={projectId}
            activityId={activityId}
            onUpdated={onUpdated}
          />
        ))}
      </div>
    </Card>
  );
}
