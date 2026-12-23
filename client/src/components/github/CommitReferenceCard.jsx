import {
  GitCommitHorizontal,
  ExternalLink,
  FileCode,
  Link2
} from "lucide-react";

import Card from "../ui/Card";
import Button from "../ui/Button";
import { formatDateTime, getSafeExternalUrl } from "../../utils/format";

export default function CommitReferenceCard({
  commit,
  projectHasRepo = false,
  canLink = false,
  onOpenSelector
}) {
  const safeUrl = getSafeExternalUrl(commit?.url);
  const changedFiles = Array.isArray(commit?.changedFiles) ? commit.changedFiles : [];

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-2.5">
          <div className="rounded-lg bg-info/10 p-2 text-info">
            <GitCommitHorizontal size={18} />
          </div>
          <div>
            <h2 className="text-base font-semibold text-foreground">
              GitHub Commit Traceability
            </h2>
            <p className="text-xs text-muted">
              Verified snapshot stored with this activity (preserved even if the project repository changes later).
            </p>
          </div>
        </div>

        {canLink && projectHasRepo && (
          <Button variant="secondary" size="sm" onClick={onOpenSelector}>
            <Link2 size={14} />
            {commit?.sha ? "Change commit" : "Link commit"}
          </Button>
        )}
      </div>

      {!commit?.sha ? (
        <div className="rounded-lg border border-dashed border-border bg-background/50 p-4 text-xs text-muted">
          {projectHasRepo
            ? "No GitHub commit has been associated with this activity yet."
            : "Configure a public GitHub repository URL on the parent project to associate commits with this activity."}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-border bg-background p-3.5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold text-primary">
                  {commit.sha.slice(0, 12)}
                </span>
                <span className="text-xs text-muted">
                  {commit.repositoryFullName}
                </span>
              </div>
              <p className="mt-1.5 whitespace-pre-wrap break-words text-sm font-medium text-foreground">
                {commit.message || "No commit message"}
              </p>
              <p className="mt-1 text-xs text-muted">
                {commit.authorName || "Unknown author"} · Committed {formatDateTime(commit.committedAt)} · Linked {formatDateTime(commit.linkedAt)}
              </p>
            </div>

            {safeUrl && (
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-primary hover:border-primary/40"
              >
                View commit
                <ExternalLink size={12} />
              </a>
            )}
          </div>

          {changedFiles.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                Changed files snapshot ({changedFiles.length})
              </p>
              <ul className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
                {changedFiles.map(file => (
                  <li
                    key={file.filename}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-background px-2.5 py-1.5 text-xs"
                  >
                    <span className="flex min-w-0 items-center gap-1.5 font-mono text-foreground">
                      <FileCode size={12} className="shrink-0 text-primary" />
                      <span className="break-all">{file.filename}</span>
                    </span>
                    <span className="shrink-0 text-[11px] text-muted">
                      <span className="text-success">+{file.additions}</span>{" "}
                      <span className="text-danger">-{file.deletions}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
