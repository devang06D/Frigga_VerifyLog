import { ShieldAlert, TrendingUp, FileCode, Flag, Layers } from "lucide-react";
import Card from "../ui/Card";
import Badge from "../ui/Badge";

const SOURCE_META = {
  category: { label: "Category", icon: Layers },
  file: { label: "File path", icon: FileCode },
  indicator: { label: "Indicator", icon: Flag }
};

export default function RiskAssessmentCard({ riskAssessment }) {
  if (!riskAssessment) return null;

  const {
    baseRisk,
    riskLevel,
    riskScore,
    escalated,
    reasons = [],
    policyVersion
  } = riskAssessment;

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-2.5">
          <div className="rounded-lg bg-warning/10 p-2 text-warning">
            <ShieldAlert size={18} />
          </div>
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Server Risk Assessment
            </h2>
            <p className="text-xs text-muted">
              Automatically classified · Policy v{policyVersion || "1.0.0"}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {escalated && (
            <Badge
              value="escalated"
              label="Escalated"
            />
          )}
          <Badge value={riskLevel} label={`${riskLevel} risk`} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg border border-border bg-background p-3">
          <p className="text-[11px] uppercase tracking-wide text-muted">Base risk</p>
          <div className="mt-1.5">
            <Badge value={baseRisk} />
          </div>
        </div>

        <div className="rounded-lg border border-border bg-background p-3">
          <p className="text-[11px] uppercase tracking-wide text-muted">Final risk</p>
          <div className="mt-1.5">
            <Badge value={riskLevel} />
          </div>
        </div>

        <div className="rounded-lg border border-border bg-background p-3">
          <p className="text-[11px] uppercase tracking-wide text-muted">Risk score</p>
          <p className="mt-1 text-lg font-bold text-foreground">
            {riskScore} <span className="text-xs font-normal text-muted">/ 4</span>
          </p>
        </div>

        <div className="rounded-lg border border-border bg-background p-3">
          <p className="text-[11px] uppercase tracking-wide text-muted">Escalation</p>
          <p className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-foreground">
            {escalated ? (
              <>
                <TrendingUp size={15} className="text-warning" />
                Escalated
              </>
            ) : (
              "None"
            )}
          </p>
        </div>
      </div>

      {reasons.length > 0 && (
        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
            Classification & Escalation Reasons ({reasons.length})
          </h3>
          <ul className="space-y-2">
            {reasons.map((reason, index) => {
              const meta = SOURCE_META[reason.source] || {
                label: reason.source || "Rule",
                icon: ShieldAlert
              };
              const Icon = meta.icon;
              return (
                <li
                  key={`${reason.source}-${index}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-background px-3 py-2 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2 text-foreground">
                    <Icon size={13} className="shrink-0 text-muted" />
                    <span className="break-all">{reason.message}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="rounded bg-surface px-1.5 py-0.5 text-[10px] text-muted">
                      {meta.label}
                    </span>
                    <Badge value={reason.risk} className="text-[10px] px-2 py-0" />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Card>
  );
}
