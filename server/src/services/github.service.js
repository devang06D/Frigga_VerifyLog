import { Octokit } from "@octokit/rest";
import { COMMIT_SHA_REGEX } from "../validators/github.validator.js";

const GITHUB_REQUEST_TIMEOUT_MS = 10000;
const MAX_CHANGED_FILES_SNAPSHOT = 100;
const OWNER_REGEX = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
const REPO_REGEX = /^[A-Za-z0-9._-]{1,100}$/;

export class GitHubServiceError extends Error {
  constructor(message, status = 502, code = "GITHUB_ERROR") {
    super(message);
    this.name = "GitHubServiceError";
    this.status = status;
    this.code = code;
  }
}

export function isValidCommitSha(sha) {
  return typeof sha === "string" && COMMIT_SHA_REGEX.test(sha.trim());
}

/**
 * Strictly parses a canonical public GitHub repository URL.
 * Rejects non-HTTPS schemes, non-github.com hosts, embedded credentials,
 * query strings, hash fragments, and extra path segments.
 */
export function parseGithubRepositoryUrl(rawUrl) {
  if (typeof rawUrl !== "string" || !rawUrl.trim()) {
    throw new GitHubServiceError(
      "GitHub repository URL is not configured for this project",
      400,
      "REPOSITORY_NOT_CONFIGURED"
    );
  }

  const trimmed = rawUrl.trim();
  let parsed;

  try {
    parsed = new URL(trimmed);
  } catch {
    throw new GitHubServiceError(
      "Invalid GitHub repository URL",
      400,
      "INVALID_REPOSITORY_URL"
    );
  }

  if (parsed.protocol !== "https:") {
    throw new GitHubServiceError(
      "GitHub repository URL must use HTTPS",
      400,
      "INVALID_REPOSITORY_URL"
    );
  }

  if (parsed.hostname.toLowerCase() !== "github.com") {
    throw new GitHubServiceError(
      "Only github.com repositories are supported",
      400,
      "INVALID_REPOSITORY_URL"
    );
  }

  if (parsed.username || parsed.password) {
    throw new GitHubServiceError(
      "Embedded credentials in repository URLs are not allowed",
      400,
      "INVALID_REPOSITORY_URL"
    );
  }

  if (parsed.search || parsed.hash) {
    throw new GitHubServiceError(
      "Repository URL must not include query strings or fragments",
      400,
      "INVALID_REPOSITORY_URL"
    );
  }

  const normalizedPath = parsed.pathname.replace(/\/+$/, "");
  const segments = normalizedPath.split("/").filter(Boolean);

  if (segments.length !== 2) {
    throw new GitHubServiceError(
      "Repository URL must follow the format https://github.com/owner/repository",
      400,
      "INVALID_REPOSITORY_URL"
    );
  }

  const [owner, repo] = segments;

  if (
    !OWNER_REGEX.test(owner) ||
    !REPO_REGEX.test(repo) ||
    repo === "." ||
    repo === ".." ||
    repo.endsWith(".git")
  ) {
    throw new GitHubServiceError(
      "Invalid GitHub repository owner or name",
      400,
      "INVALID_REPOSITORY_URL"
    );
  }

  return {
    owner,
    repo,
    fullName: `${owner}/${repo}`,
    url: `https://github.com/${owner}/${repo}`
  };
}

export function createOctokitClient(options = {}) {
  if (options.octokit) {
    return options.octokit;
  }

  const token = process.env.GITHUB_TOKEN?.trim();

  return new Octokit({
    ...(token ? { auth: token } : {}),
    userAgent: "VerifyLog/1.0",
    request: {
      timeout: options.timeoutMs || GITHUB_REQUEST_TIMEOUT_MS
    }
  });
}

export function mapGitHubError(error, context = "repository") {
  if (error instanceof GitHubServiceError) {
    return error;
  }

  const status = error?.status || error?.response?.status;
  const remaining = error?.response?.headers?.["x-ratelimit-remaining"];
  const message = String(error?.message || "");

  if (
    status === 403 &&
    (remaining === "0" || /rate limit/i.test(message))
  ) {
    return new GitHubServiceError(
      "GitHub API rate limit exceeded. Try again later or configure a server-side GITHUB_TOKEN.",
      429,
      "GITHUB_RATE_LIMITED"
    );
  }

  if (status === 401) {
    return new GitHubServiceError(
      "GitHub authentication failed. Check the server GITHUB_TOKEN configuration.",
      502,
      "GITHUB_AUTH_FAILED"
    );
  }

  if (status === 404) {
    return new GitHubServiceError(
      context === "commit"
        ? "Commit not found in the configured public GitHub repository."
        : "Public GitHub repository not found or unavailable.",
      404,
      context === "commit" ? "COMMIT_NOT_FOUND" : "REPOSITORY_NOT_FOUND"
    );
  }

  if (status === 422) {
    return new GitHubServiceError(
      context === "commit"
        ? "Invalid commit reference for this repository."
        : "GitHub rejected the repository request.",
      400,
      "GITHUB_INVALID_REQUEST"
    );
  }

  if (
    error?.name === "AbortError" ||
    error?.code === "ETIMEDOUT" ||
    /timeout|timed out/i.test(message)
  ) {
    return new GitHubServiceError(
      "GitHub API request timed out. Please try again.",
      504,
      "GITHUB_TIMEOUT"
    );
  }

  return new GitHubServiceError(
    "Unable to reach the GitHub API right now.",
    502,
    "GITHUB_UNAVAILABLE"
  );
}

function normalizeRepository(data, fallback) {
  return {
    name: String(data?.name || fallback.repo),
    fullName: String(data?.full_name || fallback.fullName),
    description: typeof data?.description === "string" ? data.description.slice(0, 1000) : "",
    defaultBranch: String(data?.default_branch || "main"),
    language: typeof data?.language === "string" ? data.language : null,
    visibility: data?.private ? "private" : String(data?.visibility || "public"),
    url: fallback.url,
    updatedAt: data?.updated_at || null,
    archived: Boolean(data?.archived)
  };
}

function normalizeCommitSummary(item, repoInfo) {
  const fullSha = String(item?.sha || "");
  const message = typeof item?.commit?.message === "string"
    ? item.commit.message.slice(0, 2000)
    : "";
  const authorName =
    item?.commit?.author?.name ||
    item?.author?.login ||
    "Unknown author";
  const committedAt =
    item?.commit?.author?.date ||
    item?.commit?.committer?.date ||
    null;

  return {
    sha: fullSha,
    shortSha: fullSha.slice(0, 7),
    message,
    title: message.split("\n")[0].slice(0, 200),
    authorName: String(authorName).slice(0, 120),
    committedAt,
    url: `${repoInfo.url}/commit/${encodeURIComponent(fullSha)}`
  };
}

function normalizeChangedFiles(files) {
  if (!Array.isArray(files)) return [];

  return files
    .filter(file => typeof file?.filename === "string" && file.filename.trim().length > 0)
    .slice(0, MAX_CHANGED_FILES_SNAPSHOT)
    .map(file => ({
      filename: file.filename.trim().slice(0, 500),
      status: String(file.status || "modified").slice(0, 40),
      additions: Number.isFinite(file.additions) && file.additions >= 0 ? file.additions : 0,
      deletions: Number.isFinite(file.deletions) && file.deletions >= 0 ? file.deletions : 0,
      changes: Number.isFinite(file.changes) && file.changes >= 0 ? file.changes : 0
    }));
}

export async function getRepositoryMetadata(repositoryUrl, options = {}) {
  const repoInfo = parseGithubRepositoryUrl(repositoryUrl);
  const octokit = createOctokitClient(options);

  try {
    const response = await octokit.rest.repos.get({
      owner: repoInfo.owner,
      repo: repoInfo.repo
    });

    return normalizeRepository(response?.data, repoInfo);
  } catch (error) {
    throw mapGitHubError(error, "repository");
  }
}

export async function listRepositoryCommits(
  repositoryUrl,
  { page = 1, perPage = 20 } = {},
  options = {}
) {
  const repoInfo = parseGithubRepositoryUrl(repositoryUrl);
  const octokit = createOctokitClient(options);

  const safePage = Number.isInteger(page) && page >= 1 && page <= 100 ? page : 1;
  const safePerPage = Number.isInteger(perPage) && perPage >= 1 && perPage <= 30 ? perPage : 20;

  try {
    const response = await octokit.rest.repos.listCommits({
      owner: repoInfo.owner,
      repo: repoInfo.repo,
      page: safePage,
      per_page: safePerPage
    });

    const items = Array.isArray(response?.data) ? response.data : [];
    const commits = items
      .filter(item => typeof item?.sha === "string" && isValidCommitSha(item.sha))
      .map(item => normalizeCommitSummary(item, repoInfo));

    return {
      repository: repoInfo,
      page: safePage,
      perPage: safePerPage,
      hasMore: items.length === safePerPage,
      commits
    };
  } catch (error) {
    throw mapGitHubError(error, "repository");
  }
}

export async function getCommitDetails(repositoryUrl, sha, options = {}) {
  const repoInfo = parseGithubRepositoryUrl(repositoryUrl);
  const trimmedSha = typeof sha === "string" ? sha.trim() : "";

  if (!isValidCommitSha(trimmedSha)) {
    throw new GitHubServiceError(
      "Invalid GitHub commit SHA",
      400,
      "INVALID_COMMIT_SHA"
    );
  }

  const octokit = createOctokitClient(options);

  try {
    const response = await octokit.rest.repos.getCommit({
      owner: repoInfo.owner,
      repo: repoInfo.repo,
      ref: trimmedSha
    });

    const data = response?.data || {};
    const fullSha = String(data.sha || trimmedSha);
    const summary = normalizeCommitSummary({ ...data, sha: fullSha }, repoInfo);
    const changedFiles = normalizeChangedFiles(data.files);

    return {
      ...summary,
      repositoryFullName: repoInfo.fullName,
      repositoryUrl: repoInfo.url,
      stats: {
        additions: Number(data.stats?.additions) || 0,
        deletions: Number(data.stats?.deletions) || 0,
        total: Number(data.stats?.total) || 0
      },
      totalFilesChanged: Array.isArray(data.files) ? data.files.length : changedFiles.length,
      changedFilesTruncated: Array.isArray(data.files) && data.files.length > MAX_CHANGED_FILES_SNAPSHOT,
      changedFiles
    };
  } catch (error) {
    throw mapGitHubError(error, "commit");
  }
}
