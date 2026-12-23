import { CheckCircle2, AlertCircle, Send, Info } from "lucide-react";
import Card from "../ui/Card";
import ProgressBar from "../ui/ProgressBar";
import Button from "../ui/Button";
import { getVerificationSummary } from "../../utils/verification";
import { formatPercentage } from "../../utils/format";

export default function VerificationProgress({
  activity,
  canSubmit,
  submitting,
  submitBlockers = [],
  onSubmitForReview
}) {
  const verification = activity?.verification;
  const coverage = Number(activity?.coverage) || 0;
  const summary = getVerificationSummary(verification);

  const isEditableStatus = ["draft", "in_verification"].includes(activity?.status);
  const displayBlockers = submitBlockers.length > 0
    ? submitBlockers
    : summary.submissionBlockers;

  return (
    <Card className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Verification Progress
          </h2>
          <p className="mt-1 text-xs text-muted">
            Coverage measures completion of required verification checks, not AI correctness or model trustworthiness.
          </p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-foreground">
            {formatPercentage(coverage)}
          </p>
          <p className="text-[11px] text-muted">
            Min. required: {summary.minimumCoverage}%
          </p>
        </div>
      </div>

      <ProgressBar
        value={coverage}
        threshold={summary.minimumCoverage}
        size="lg"
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg border border-border bg-background p-3">
          <p className="text-[11px] text-muted">Checks completed</p>
          <p className="mt-1 text-sm font-semibold text-foreground">
            {summary.completedChecks} / {summary.totalChecks}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-background p-3">
          <p className="text-[11px] text-muted">Mandatory checks</p>
          <p className="mt-1 text-sm font-semibold text-foreground">
            {summary.completedRequiredChecks} / {summary.requiredChecks}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-background p-3">
          <p className="text-[11px] text-muted">Weighted points</p>
          <p className="mt-1 text-sm font-semibold text-foreground">
            {summary.completedWeight} / {summary.totalWeight}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-background p-3">
          <p className="text-[11px] text-muted">Projected w/ review</p>
          <p className="mt-1 text-sm font-semibold text-primary">
            {formatPercentage(summary.projectedCoverage)}
          </p>
        </div>
      </div>

      {/* Explain submission readiness vs final approval */}
      <div className="flex items-start gap-2.5 rounded-lg border border-info/25 bg-info/5 p-3 text-xs text-muted">
        <Info size={15} className="mt-0.5 shrink-0 text-info" />
        <p className="leading-relaxed">
          <span className="font-semibold text-foreground">Submission vs. Approval:</span>{" "}
          You can submit this activity before the <span className="text-foreground">Independent review</span> check is completed. Once submitted, a separate reviewer completes that check during the final approval gate.
        </p>
      </div>

      {isEditableStatus && (
        <div className="space-y-3 border-t border-border pt-4">
          {displayBlockers.length > 0 ? (
            <div className="rounded-lg border border-warning/30 bg-warning/10 p-3.5 text-xs text-warning">
              <div className="flex items-center gap-2 font-semibold">
                <AlertCircle size={15} className="shrink-0" />
                Remaining requirements before submission
              </div>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-warning/90">
                {displayBlockers.map((blocker, index) => (
                  <li key={index}>{blocker}</li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 p-3 text-xs text-success">
              <CheckCircle2 size={15} className="shrink-0" />
              Ready to submit for independent review (projected coverage: {formatPercentage(summary.projectedCoverage)}).
            </div>
          )}

          {canSubmit && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-muted">
                Submitting locks this activity until an independent reviewer records a decision.
              </p>
              <Button
                onClick={onSubmitForReview}
                loading={submitting}
                disabled={!summary.submissionEligible}
              >
                <Send size={15} />
                Submit for independent review
              </Button>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
