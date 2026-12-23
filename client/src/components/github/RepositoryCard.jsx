import {
  GitBranch,
  ExternalLink,
  RefreshCw,
  Code2,
  AlertCircle,
  Clock,
  Globe
} from "lucide-react";

import Card from "../ui/Card";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import { formatDate, getSafeExternalUrl } from "../../utils/format";

export default function RepositoryCard({
  repositoryUrl,
  configured = false,
  repository = null,
  loading = false,
  error = "",
  errorCode = "",
  onRefresh
}) {
  const safeRepoUrl = getSafeExternalUrl(repository?.url || repositoryUrl);

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-2.5">
          <div className="rounded-lg bg-info/10 p-2 text-info">
            <GitBranch size={18} />
          </div>
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Public GitHub Repository
            </h2>
            <p className="text-xs text-muted">
              Read-only metadata connection. VerifyLog does not own or modify this repository.
            </p>
          </div>
        </div>

        {onRefresh && repositoryUrl && (
          <Button
            variant="secondary"
            size="sm"
            onClick={onRefresh}
            loading={loading}
          >
            <RefreshCw size={14} />
            Refresh
          </Button>
        )}
      </div>

      {!repositoryUrl && !configured && (
        <div className="rounded-lg border border-dashed border-border bg-background/50 p-4 text-sm text-muted">
          No GitHub repository URL is configured for this project. Edit the project settings to connect a public GitHub repository (<code className="text-xs text-foreground">https://github.com/owner/repo</code>).
        </div>
      )}

      {repositoryUrl && loading && !repository && (
        <div className="space-y-2.5">
          <div className="h-5 w-48 animate-pulse rounded bg-background" />
          <div className="h-4 w-full animate-pulse rounded bg-background" />
          <div className="grid gap-3 pt-1 sm:grid-cols-3">
            <div className="h-14 animate-pulse rounded-lg bg-background" />
            <div className="h-14 animate-pulse rounded-lg bg-background" />
            <div className="h-14 animate-pulse rounded-lg bg-background" />
          </div>
        </div>
      )}

      {repositoryUrl && error && (
        <div
          role="alert"
          className={
            errorCode === "GITHUB_RATE_LIMITED"
              ? "flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning/10 p-3.5 text-xs text-warning"
              : "flex items-start gap-2.5 rounded-lg border border-danger/30 bg-danger/10 p-3.5 text-xs text-danger"
          }
        >
          {errorCode === "GITHUB_RATE_LIMITED" ? (
            <Clock size={16} className="mt-0.5 shrink-0" />
          ) : (
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
          )}
          <div>
            <p className="font-semibold">
              {errorCode === "GITHUB_RATE_LIMITED"
                ? "GitHub API rate limit exceeded"
                : "Repository metadata unavailable"}
            </p>
            <p className="mt-1 opacity-90">{error}</p>
          </div>
        </div>
      )}

      {repository && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {safeRepoUrl ? (
                  <a
                    href={safeRepoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-base font-semibold text-primary hover:underline"
                  >
                    <span className="break-all">{repository.fullName}</span>
                    <ExternalLink size={14} className="shrink-0" />
                  </a>
                ) : (
                  <span className="text-base font-semibold text-foreground">
                    {repository.fullName}
                  </span>
                )}
                <Badge value={repository.archived ? "archived" : "active"} />
                <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 text-[11px] text-muted capitalize">
                  <Globe size={11} />
                  {repository.visibility}
                </span>
              </div>
              {repository.description && (
                <p className="mt-1.5 text-sm text-muted">
                  {repository.description}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-border bg-background p-3">
              <p className="text-[11px] uppercase tracking-wide text-muted">
                Default branch
              </p>
              <p className="mt-1 flex items-center gap-1.5 font-mono text-xs font-semibold text-foreground">
                <GitBranch size={13} className="text-primary" />
                {repository.defaultBranch}
              </p>
            </div>

            <div className="rounded-lg border border-border bg-background p-3">
              <p className="text-[11px] uppercase tracking-wide text-muted">
                Primary language
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Code2 size={13} className="text-info" />
                {repository.language || "Not detected"}
              </p>
            </div>

            <div className="rounded-lg border border-border bg-background p-3">
              <p className="text-[11px] uppercase tracking-wide text-muted">
                Last updated
              </p>
              <p className="mt-1 text-xs font-semibold text-foreground">
                {formatDate(repository.updatedAt)}
              </p>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
