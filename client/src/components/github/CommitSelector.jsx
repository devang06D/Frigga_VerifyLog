import { useState, useEffect, useCallback } from "react";
import { AlertTriangle, Link2 } from "lucide-react";

import Modal from "../ui/Modal";
import Button from "../ui/Button";
import CommitList from "./CommitList";
import CommitDetails from "./CommitDetails";
import { githubApi } from "../../api/github.api";
import { getApiError, isCanceledError } from "../../utils/apiError";

function CommitSelectorBody({
  teamId,
  projectId,
  allowSyncFiles = true,
  hasVerificationProgress = false,
  confirmLabel = "Link commit",
  submitting = false,
  onConfirm,
  onClose
}) {
  const [commits, setCommits] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingList, setLoadingList] = useState(false);
  const [listError, setListError] = useState("");

  const [selectedSha, setSelectedSha] = useState("");
  const [commitDetails, setCommitDetails] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  const [syncFiles, setSyncFiles] = useState(false);

  const loadCommits = useCallback(async (targetPage, signal) => {
    setLoadingList(true);
    setListError("");
    try {
      const data = await githubApi.listCommits(
        teamId,
        projectId,
        { page: targetPage, perPage: 20 },
        { signal }
      );
      setCommits(data.commits || []);
      setHasMore(Boolean(data.hasMore));
      setPage(data.page || targetPage);
    } catch (err) {
      if (isCanceledError(err)) return;
      setListError(getApiError(err));
    } finally {
      if (!signal?.aborted) {
        setLoadingList(false);
      }
    }
  }, [teamId, projectId]);

  useEffect(() => {
    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (!controller.signal.aborted) {
        loadCommits(1, controller.signal);
      }
    });
    return () => controller.abort();
  }, [loadCommits]);

  const handleSelectCommit = async (commit) => {
    setSelectedSha(commit.sha);
    setCommitDetails(null);
    setDetailsError("");
    setLoadingDetails(true);
    try {
      const data = await githubApi.getCommit(teamId, projectId, commit.sha);
      setCommitDetails(data.commit);
    } catch (err) {
      setDetailsError(getApiError(err));
    } finally {
      setLoadingDetails(false);
    }
  };

  const handlePageChange = (nextPage) => {
    loadCommits(nextPage);
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
            Recent Commits
          </h3>
          <CommitList
            commits={commits}
            selectedSha={selectedSha}
            onSelect={handleSelectCommit}
            loading={loadingList}
            error={listError}
            page={page}
            hasMore={hasMore}
            onPageChange={handlePageChange}
          />
        </div>

        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
            Selected Commit Details
          </h3>
          {!selectedSha ? (
            <div className="rounded-xl border border-dashed border-border bg-background/40 p-6 text-center text-xs text-muted">
              Select a commit from the list to inspect its metadata and changed files.
            </div>
          ) : (
            <CommitDetails
              commit={commitDetails}
              loading={loadingDetails}
              error={detailsError}
            />
          )}
        </div>
      </div>

      {allowSyncFiles && commitDetails && (
        <div className="space-y-3 border-t border-border pt-4">
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-background p-3.5">
            <input
              type="checkbox"
              checked={syncFiles}
              onChange={e => setSyncFiles(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-border accent-primary"
            />
            <div className="text-xs">
              <p className="font-semibold text-foreground">
                Import changed file paths into activity &quot;Files Touched&quot;
              </p>
              <p className="mt-0.5 text-muted">
                Merges {commitDetails.changedFiles?.length || 0} file path(s) from this commit without removing paths you already entered.
              </p>
            </div>
          </label>

          {syncFiles && hasVerificationProgress && (
            <div className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs text-warning">
              <AlertTriangle size={15} className="mt-0.5 shrink-0" />
              Importing new file paths triggers server-side risk reassessment and resets verification coverage back to 0%.
            </div>
          )}
        </div>
      )}

      <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
        <Button variant="secondary" onClick={onClose} disabled={submitting}>
          Cancel
        </Button>
        <Button
          disabled={!commitDetails || loadingDetails}
          loading={submitting}
          onClick={() => onConfirm?.(commitDetails, { syncFiles })}
        >
          <Link2 size={15} />
          {confirmLabel}
        </Button>
      </div>
    </div>
  );
}

export default function CommitSelector({
  open,
  onClose,
  teamId,
  projectId,
  title = "Select GitHub Commit",
  description = "Browse commits from the project's configured public GitHub repository. Commit metadata is fetched and verified on the server.",
  allowSyncFiles = true,
  hasVerificationProgress = false,
  confirmLabel = "Link commit",
  submitting = false,
  onConfirm
}) {
  return (
    <Modal
      open={open}
      onClose={submitting ? undefined : onClose}
      title={title}
      description={description}
      size="xl"
    >
      {open && (
        <CommitSelectorBody
          key={`${teamId}-${projectId}`}
          teamId={teamId}
          projectId={projectId}
          allowSyncFiles={allowSyncFiles}
          hasVerificationProgress={hasVerificationProgress}
          confirmLabel={confirmLabel}
          submitting={submitting}
          onConfirm={onConfirm}
          onClose={onClose}
        />
      )}
    </Modal>
  );
}
