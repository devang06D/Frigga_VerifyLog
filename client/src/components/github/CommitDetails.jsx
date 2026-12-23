import { ExternalLink, FileCode, GitCommitHorizontal } from "lucide-react";
import { formatDateTime, getSafeExternalUrl } from "../../utils/format";

const FILE_STATUS_STYLES = {
  added: "bg-success/10 text-success border-success/20",
  removed: "bg-danger/10 text-danger border-danger/20",
  renamed: "bg-info/10 text-info border-info/20",
  modified: "bg-warning/10 text-warning border-warning/20"
};

export default function CommitDetails({ commit, loading = false, error = "" }) {
  if (loading) {
    return (
      <div className="space-y-3 rounded-xl border border-border bg-background p-4">
        <div className="h-5 w-2/3 animate-pulse rounded bg-surface" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-surface" />
        <div className="h-24 animate-pulse rounded bg-surface" />
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-lg border border-danger/30 bg-danger/10 p-3.5 text-xs text-danger"
      >
        {error}
      </div>
    );
  }

  if (!commit) return null;

  const safeUrl = getSafeExternalUrl(commit.url);
  const changedFiles = Array.isArray(commit.changedFiles) ? commit.changedFiles : [];

  return (
    <div className="space-y-4 rounded-xl border border-border bg-background p-4">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border/70 pb-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <GitCommitHorizontal size={16} className="text-primary" />
            <span className="font-mono text-xs font-semibold text-primary">
              {commit.sha?.slice(0, 12)}
            </span>
          </div>
          <p className="mt-1.5 whitespace-pre-wrap break-words text-sm font-semibold text-foreground">
            {commit.message || "No commit message"}
          </p>
          <p className="mt-1 text-xs text-muted">
            {commit.authorName || "Unknown author"} · {formatDateTime(commit.committedAt)}
          </p>
        </div>

        {safeUrl && (
          <a
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-medium text-primary hover:border-primary/40"
          >
            Open on GitHub
            <ExternalLink size={12} />
          </a>
        )}
      </div>

      {commit.stats && (
        <div className="flex flex-wrap gap-3 text-xs">
          <span className="rounded-md border border-border bg-surface px-2.5 py-1 text-foreground">
            {commit.totalFilesChanged ?? changedFiles.length} files changed
          </span>
          <span className="rounded-md border border-success/20 bg-success/10 px-2.5 py-1 font-medium text-success">
            +{commit.stats.additions}
          </span>
          <span className="rounded-md border border-danger/20 bg-danger/10 px-2.5 py-1 font-medium text-danger">
            -{commit.stats.deletions}
          </span>
        </div>
      )}

      {changedFiles.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            Changed files ({changedFiles.length}
            {commit.changedFilesTruncated ? ", truncated" : ""})
          </p>
          <ul className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
            {changedFiles.map(file => (
              <li
                key={file.filename}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-surface px-2.5 py-1.5 text-xs"
              >
                <div className="flex min-w-0 items-center gap-1.5">
                  <FileCode size={13} className="shrink-0 text-primary" />
                  <span className="break-all font-mono text-foreground">
                    {file.filename}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2 text-[11px]">
                  <span
                    className={`rounded-full border px-2 py-0 capitalize ${
                      FILE_STATUS_STYLES[file.status] || FILE_STATUS_STYLES.modified
                    }`}
                  >
                    {file.status}
                  </span>
                  <span className="text-success">+{file.additions}</span>
                  <span className="text-danger">-{file.deletions}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
