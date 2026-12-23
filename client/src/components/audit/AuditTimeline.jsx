import {
  History,
  FilePlus2,
  Pencil,
  Archive,
  CheckSquare,
  Send,
  ShieldCheck,
  GitCommitHorizontal,
  Sparkles
} from "lucide-react";

import Card from "../ui/Card";
import Badge from "../ui/Badge";
import { AUDIT_ACTION_META, AUDIT_LIST_LIMIT } from "../../config/constants";
import { getDisplayName, formatDateTime, formatLabel } from "../../utils/format";

const ACTION_ICONS = {
  "activity.created": FilePlus2,
  "activity.updated": Pencil,
  "activity.archived": Archive,
  "verification.check_updated": CheckSquare,
  "verification.submitted": Send,
  "review.completed": ShieldCheck,
  "github.commit_linked": GitCommitHorizontal,
  "ai.recommendation_generated": Sparkles
};

function renderSafeMetadata(metadata) {
  if (!metadata || typeof metadata !== "object") return null;

  const entries = Object.entries(metadata).filter(
    ([key, value]) =>
      value !== undefined &&
      value !== null &&
      value !== "" &&
      !/(token|secret|password|authorization|cookie)/i.test(key)
  );

  if (entries.length === 0) return null;

  return (
    <dl className="mt-2.5 flex flex-wrap gap-2">
      {entries.map(([key, value]) => {
        const displayValue = Array.isArray(value)
          ? value.join(", ")
          : typeof value === "boolean"
            ? (value ? "Yes" : "No")
            : key === "coverage"
              ? `${value}%`
              : String(value).replaceAll("_", " ");

        if (!displayValue) return null;

        return (
          <div
            key={key}
            className="inline-flex items-center gap-1 rounded-md border border-border/70 bg-surface px-2 py-0.5 text-[11px]"
          >
            <dt className="text-muted">{formatLabel(key)}:</dt>
            <dd className="font-medium text-foreground break-all">{displayValue}</dd>
          </div>
        );
      })}
    </dl>
  );
}

export default function AuditTimeline({
  logs = [],
  loading = false,
  error = ""
}) {
  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <History size={18} className="text-primary" />
          <h2 className="text-base font-semibold text-foreground">
            Audit Timeline
          </h2>
        </div>
        <span className="text-xs text-muted">
          {logs.length} {logs.length === 1 ? "event" : "events"}
          {logs.length >= AUDIT_LIST_LIMIT ? ` (latest ${AUDIT_LIST_LIMIT})` : ""}
        </span>
      </div>

      {loading && (
        <div className="space-y-3">
          {[1, 2, 3].map(item => (
            <div key={item} className="h-16 animate-pulse rounded-lg bg-background" />
          ))}
        </div>
      )}

      {!loading && error && (
        <p className="rounded-lg border border-danger/25 bg-danger/10 p-3 text-xs text-danger">
          {error}
        </p>
      )}

      {!loading && !error && logs.length === 0 && (
        <p className="py-4 text-center text-sm text-muted">
          No audit events recorded for this activity.
        </p>
      )}

      {!loading && !error && logs.length > 0 && (
        <ol className="relative space-y-4 border-l border-border pl-6">
          {logs.map(log => {
            const meta = AUDIT_ACTION_META[log.action] || {
              label: formatLabel(log.action),
              description: ""
            };
            const Icon = ACTION_ICONS[log.action] || History;
            const actorName = getDisplayName(log.actor, "Unknown user");

            return (
              <li key={log._id} className="relative">
                <span
                  aria-hidden="true"
                  className="absolute -left-[33px] top-1 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-sidebar text-primary"
                >
                  <Icon size={12} />
                </span>

                <div className="rounded-lg border border-border/70 bg-background p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {meta.label}
                      </span>
                      {log.actorRole && (
                        <Badge value={log.actorRole} className="px-2 py-0 text-[10px]" />
                      )}
                    </div>
                    <time className="text-xs text-muted">
                      {formatDateTime(log.createdAt)}
                    </time>
                  </div>

                  {meta.description && (
                    <p className="mt-1 text-xs text-muted">
                      {meta.description}
                    </p>
                  )}

                  <p className="mt-1.5 text-xs text-muted">
                    Actor: <span className="font-medium text-foreground">{actorName}</span>
                  </p>

                  {renderSafeMetadata(log.metadata)}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </Card>
  );
}
