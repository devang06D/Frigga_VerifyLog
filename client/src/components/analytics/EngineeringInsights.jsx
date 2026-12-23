import {
  AlertTriangle,
  Clock,
  CheckSquare,
  FileWarning,
  Info,
  FolderKanban
} from "lucide-react";

import Card from "../ui/Card";
import Badge from "../ui/Badge";
import { formatCategory } from "../../utils/format";

const fmtRate = (value) => (value === null || value === undefined ? "N/A" : `${value}%`);

export default function EngineeringInsights({ insights }) {
  if (!insights) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-2 rounded-lg border border-border bg-surface/60 px-4 py-2.5 text-xs text-muted">
        <Info size={14} className="mt-0.5 shrink-0 text-primary" />
        <span>
          <strong className="text-foreground">Deterministic insights (n={insights.sampleSize}):</strong>{" "}
          {insights.methodologyNote}
        </span>
      </div>

      {/* Bottleneck highlights */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted">Critical Awaiting Review</span>
            <AlertTriangle size={16} className="text-danger" />
          </div>
          <p className="text-2xl font-bold text-foreground">
            {insights.criticalAwaitingReview?.count || 0}
          </p>
          {insights.criticalAwaitingReview?.items?.length > 0 && (
            <ul className="space-y-1 pt-1 text-xs text-muted">
              {insights.criticalAwaitingReview.items.slice(0, 3).map(item => (
                <li key={item.id} className="truncate">
                  • <span className="text-foreground">{item.title}</span> ({item.projectName})
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted">High Risk Awaiting Verification</span>
            <Clock size={16} className="text-warning" />
          </div>
          <p className="text-2xl font-bold text-foreground">
            {insights.highAwaitingVerification?.count || 0}
          </p>
          {insights.highAwaitingVerification?.items?.length > 0 && (
            <ul className="space-y-1 pt-1 text-xs text-muted">
              {insights.highAwaitingVerification.items.slice(0, 3).map(item => (
                <li key={item.id} className="truncate">
                  • <span className="text-foreground">{item.title}</span> ({item.coverage}%)
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted">Missing Required Evidence</span>
            <FileWarning size={16} className="text-info" />
          </div>
          <p className="text-2xl font-bold text-foreground">
            {insights.missingEvidence?.count || 0}
          </p>
          <p className="text-xs text-muted">
            Incomplete activities with pending mandatory evidence fields.
          </p>
        </Card>
      </div>

      {/* Tables */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Most frequently incomplete checks */}
        <Card className="space-y-3">
          <div className="flex items-center gap-2 border-b border-border pb-2.5">
            <CheckSquare size={16} className="text-primary" />
            <h3 className="text-sm font-semibold text-foreground">
              Frequently Incomplete Verification Checks
            </h3>
          </div>

          {!insights.mostIncompleteChecks?.length ? (
            <p className="text-xs text-muted">No checklist items in the selected scope.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-muted">
                  <tr className="border-b border-border">
                    <th className="py-2 pr-3 font-medium">Check</th>
                    <th className="py-2 px-2 font-medium text-right">Incomplete</th>
                    <th className="py-2 pl-2 font-medium text-right">Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {insights.mostIncompleteChecks.map(check => (
                    <tr key={check.checkId}>
                      <td className="py-2.5 pr-3 text-foreground">{check.label}</td>
                      <td className="py-2.5 px-2 text-right text-muted">
                        {check.incompleteCount} / {check.totalApplicable}
                      </td>
                      <td className="py-2.5 pl-2 text-right font-semibold text-foreground">
                        {fmtRate(check.incompleteRate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Project turnaround & incomplete mandatory */}
        <Card className="space-y-3">
          <div className="flex items-center gap-2 border-b border-border pb-2.5">
            <FolderKanban size={16} className="text-primary" />
            <h3 className="text-sm font-semibold text-foreground">
              Review Turnaround by Project
            </h3>
          </div>

          {!insights.turnaroundByProject?.length ? (
            <p className="text-xs text-muted">No project activity data available.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-muted">
                  <tr className="border-b border-border">
                    <th className="py-2 pr-3 font-medium">Project</th>
                    <th className="py-2 px-2 font-medium text-right">Avg. Turnaround</th>
                    <th className="py-2 pl-2 font-medium text-right">Reviewed (n)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {insights.turnaroundByProject.map(row => (
                    <tr key={row.projectId}>
                      <td className="py-2.5 pr-3 text-foreground">{row.projectName}</td>
                      <td className="py-2.5 px-2 text-right font-semibold text-foreground">
                        {row.averageTurnaroundHours !== null ? `${row.averageTurnaroundHours} h` : "N/A"}
                      </td>
                      <td className="py-2.5 pl-2 text-right text-muted">{row.sampleSize}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* AI tool outcome distribution */}
        <Card className="space-y-3">
          <h3 className="border-b border-border pb-2.5 text-sm font-semibold text-foreground">
            Observed Review Outcomes by AI Tool
          </h3>
          {!insights.aiToolOutcomes?.length ? (
            <p className="text-xs text-muted">No records in selected scope.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-muted">
                  <tr className="border-b border-border">
                    <th className="py-2 pr-2 font-medium">Tool</th>
                    <th className="py-2 px-2 font-medium text-right">Total</th>
                    <th className="py-2 px-2 font-medium text-right">Reviewed (n)</th>
                    <th className="py-2 px-2 font-medium text-right">Accepted*</th>
                    <th className="py-2 pl-2 font-medium text-right">Rejected</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {insights.aiToolOutcomes.map(row => (
                    <tr key={row.aiTool}>
                      <td className="py-2.5 pr-2 font-medium text-foreground">{row.aiTool}</td>
                      <td className="py-2.5 px-2 text-right text-muted">{row.total}</td>
                      <td className="py-2.5 px-2 text-right text-muted">{row.reviewed}</td>
                      <td className="py-2.5 px-2 text-right font-semibold text-success">
                        {fmtRate(row.acceptanceRate)}
                      </td>
                      <td className="py-2.5 pl-2 text-right text-danger">
                        {fmtRate(row.rejectionRate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="text-[11px] text-muted">
            *Includes accepted + modified &amp; accepted divided by completed reviewed activities. Small sample sizes do not imply tool superiority.
          </p>
        </Card>

        {/* Category modification rates */}
        <Card className="space-y-3">
          <h3 className="border-b border-border pb-2.5 text-sm font-semibold text-foreground">
            Modification Rates by Activity Category
          </h3>
          {!insights.categoryModificationRates?.length ? (
            <p className="text-xs text-muted">No records in selected scope.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-muted">
                  <tr className="border-b border-border">
                    <th className="py-2 pr-2 font-medium">Category</th>
                    <th className="py-2 px-2 font-medium text-right">Reviewed (n)</th>
                    <th className="py-2 px-2 font-medium text-right">Modified</th>
                    <th className="py-2 pl-2 font-medium text-right">Rejected</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {insights.categoryModificationRates.map(row => (
                    <tr key={row.category}>
                      <td className="py-2.5 pr-2 text-foreground">{formatCategory(row.category)}</td>
                      <td className="py-2.5 px-2 text-right text-muted">{row.reviewed}</td>
                      <td className="py-2.5 px-2 text-right font-semibold text-primary">
                        {fmtRate(row.modificationRate)}
                      </td>
                      <td className="py-2.5 pl-2 text-right text-danger">
                        {fmtRate(row.rejectionRate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      {/* Projects with incomplete mandatory checks */}
      {insights.projectsWithIncompleteMandatory?.length > 0 && (
        <Card className="space-y-3">
          <h3 className="border-b border-border pb-2.5 text-sm font-semibold text-foreground">
            Projects with Incomplete Mandatory Verification
          </h3>
          <div className="flex flex-wrap gap-2">
            {insights.projectsWithIncompleteMandatory.map(project => (
              <div
                key={project.projectId}
                className="flex items-center gap-2 rounded-lg border border-warning/30 bg-warning/5 px-3 py-1.5 text-xs"
              >
                <span className="font-medium text-foreground">{project.projectName}</span>
                <Badge
                  value="high"
                  label={`${project.incompleteMandatoryActivities} / ${project.totalActivities} pending`}
                  className="px-2 py-0 text-[10px]"
                />
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
