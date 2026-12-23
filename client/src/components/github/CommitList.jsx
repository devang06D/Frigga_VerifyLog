import { GitCommitHorizontal, ExternalLink, ChevronLeft, ChevronRight } from "lucide-react";
import Button from "../ui/Button";
import { formatDateTime, getSafeExternalUrl } from "../../utils/format";
import { cn } from "../../utils/cn";

export default function CommitList({
  commits = [],
  selectedSha = "",
  onSelect,
  loading = false,
  error = "",
  page = 1,
  hasMore = false,
  onPageChange
}) {
  if (loading && commits.length === 0) {
    return (
      <div className="space-y-2.5">
        {[1, 2, 3, 4].map(item => (
          <div key={item} className="h-16 animate-pulse rounded-lg bg-background" />
        ))}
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

  if (commits.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-border bg-background/40 p-5 text-center text-xs text-muted">
        No commits returned from the repository.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <ul className="space-y-2">
        {commits.map(commit => {
          const isSelected = selectedSha === commit.sha;
          const safeUrl = getSafeExternalUrl(commit.url);

          return (
            <li key={commit.sha}>
              <div
                className={cn(
                  "flex flex-col gap-2 rounded-lg border p-3 transition-colors sm:flex-row sm:items-center sm:justify-between",
                  isSelected
                    ? "border-primary/60 bg-primary/5"
                    : "border-border bg-background hover:border-slate-500"
                )}
              >
                <button
                  type="button"
                  onClick={() => onSelect?.(commit)}
                  className="min-w-0 flex-1 text-left focus:outline-none"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <GitCommitHorizontal size={14} className="shrink-0 text-primary" />
                    <span className="font-mono text-xs font-semibold text-primary">
                      {commit.shortSha || commit.sha?.slice(0, 7)}
                    </span>
                    <span className="truncate text-sm font-medium text-foreground">
                      {commit.title || commit.message?.split("\n")[0] || "Untitled commit"}
                    </span>
                  </div>
                  <p className="mt-1 pl-5 text-xs text-muted">
                    {commit.authorName || "Unknown author"} · {formatDateTime(commit.committedAt)}
                  </p>
                </button>

                {safeUrl && (
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="View commit on GitHub"
                    className="inline-flex shrink-0 items-center gap-1 self-start rounded-md border border-border bg-surface px-2 py-1 text-[11px] font-medium text-muted hover:text-primary sm:self-center"
                  >
                    GitHub
                    <ExternalLink size={11} />
                  </a>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {onPageChange && (page > 1 || hasMore) && (
        <div className="flex items-center justify-between border-t border-border/70 pt-3 text-xs">
          <span className="text-muted">Page {page}</span>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={page <= 1 || loading}
              onClick={() => onPageChange(page - 1)}
            >
              <ChevronLeft size={14} />
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={!hasMore || loading}
              onClick={() => onPageChange(page + 1)}
            >
              Next
              <ChevronRight size={14} />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
