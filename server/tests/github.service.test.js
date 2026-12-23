import { describe, it, expect, vi } from "vitest";
import {
  parseGithubRepositoryUrl,
  isValidCommitSha,
  getRepositoryMetadata,
  listRepositoryCommits,
  getCommitDetails,
  mapGitHubError,
  GitHubServiceError
} from "../src/services/github.service.js";

describe("GitHub URL and SHA validation", () => {
  it("parses canonical public GitHub repository URLs", () => {
    const result = parseGithubRepositoryUrl("https://github.com/vercel/next.js/");
    expect(result).toEqual({
      owner: "vercel",
      repo: "next.js",
      fullName: "vercel/next.js",
      url: "https://github.com/vercel/next.js"
    });
  });

  it("rejects non-HTTPS, external hosts, credentials, queries, and extra paths", () => {
    const invalidUrls = [
      "",
      "http://github.com/owner/repo",
      "https://evil.com/owner/repo",
      "https://github.com.evil.com/owner/repo",
      "https://user:pass@github.com/owner/repo",
      "https://github.com/owner/repo?tab=readme",
      "https://github.com/owner/repo#section",
      "https://github.com/owner/repo/tree/main",
      "https://github.com/owner/repo.git",
      "https://github.com/only-owner",
      "http://169.254.169.254/latest/meta-data"
    ];

    for (const url of invalidUrls) {
      expect(() => parseGithubRepositoryUrl(url)).toThrow(GitHubServiceError);
    }
  });

  it("validates commit SHAs", () => {
    expect(isValidCommitSha("abc1234")).toBe(true);
    expect(isValidCommitSha("0123456789abcdef0123456789abcdef01234567")).toBe(true);
    expect(isValidCommitSha("abc12")).toBe(false);
    expect(isValidCommitSha("not-a-sha!")).toBe(false);
    expect(isValidCommitSha("../../etc/passwd")).toBe(false);
  });
});

describe("GitHub service normalization and error handling", () => {
  it("normalizes repository metadata without leaking extra raw fields", async () => {
    const mockOctokit = {
      rest: {
        repos: {
          get: vi.fn().mockResolvedValue({
            data: {
              name: "verifylog",
              full_name: "acme/verifylog",
              description: "Verification platform",
              default_branch: "main",
              language: "JavaScript",
              visibility: "public",
              private: false,
              updated_at: "2026-12-01T10:00:00Z",
              archived: false,
              permissions: { admin: true }
            }
          })
        }
      }
    };

    const metadata = await getRepositoryMetadata("https://github.com/acme/verifylog", {
      octokit: mockOctokit
    });

    expect(metadata).toEqual({
      name: "verifylog",
      fullName: "acme/verifylog",
      description: "Verification platform",
      defaultBranch: "main",
      language: "JavaScript",
      visibility: "public",
      url: "https://github.com/acme/verifylog",
      updatedAt: "2026-12-01T10:00:00Z",
      archived: false
    });
    expect(metadata.permissions).toBeUndefined();
  });

  it("normalizes commits and excludes author email addresses", async () => {
    const sha = "a".repeat(40);
    const mockOctokit = {
      rest: {
        repos: {
          listCommits: vi.fn().mockResolvedValue({
            data: [
              {
                sha,
                commit: {
                  message: "Add JWT validation\n\nDetailed description",
                  author: {
                    name: "Jane Dev",
                    email: "private@example.com",
                    date: "2026-12-05T12:00:00Z"
                  }
                }
              }
            ]
          })
        }
      }
    };

    const result = await listRepositoryCommits(
      "https://github.com/acme/verifylog",
      { page: 1, perPage: 20 },
      { octokit: mockOctokit }
    );

    expect(result.commits).toHaveLength(1);
    expect(result.commits[0].shortSha).toBe("aaaaaaa");
    expect(result.commits[0].authorName).toBe("Jane Dev");
    expect(result.commits[0].authorEmail).toBeUndefined();
    expect(JSON.stringify(result.commits[0])).not.toContain("private@example.com");
  });

  it("normalizes commit details and changed files snapshot", async () => {
    const sha = "b".repeat(40);
    const mockOctokit = {
      rest: {
        repos: {
          getCommit: vi.fn().mockResolvedValue({
            data: {
              sha,
              commit: {
                message: "Refactor auth middleware",
                author: { name: "Alex", date: "2026-12-06T09:30:00Z" }
              },
              stats: { additions: 42, deletions: 10, total: 52 },
              files: [
                {
                  filename: "server/src/middleware/auth.middleware.js",
                  status: "modified",
                  additions: 42,
                  deletions: 10,
                  changes: 52,
                  patch: "@@ -1 +1 @@ secret patch content"
                }
              ]
            }
          })
        }
      }
    };

    const details = await getCommitDetails("https://github.com/acme/verifylog", sha, {
      octokit: mockOctokit
    });

    expect(details.repositoryFullName).toBe("acme/verifylog");
    expect(details.changedFiles).toHaveLength(1);
    expect(details.changedFiles[0]).toEqual({
      filename: "server/src/middleware/auth.middleware.js",
      status: "modified",
      additions: 42,
      deletions: 10,
      changes: 52
    });
    expect(details.changedFiles[0].patch).toBeUndefined();
  });

  it("maps rate limit, 404, auth failure, and timeout errors cleanly", () => {
    const rateLimited = mapGitHubError({
      status: 403,
      response: { headers: { "x-ratelimit-remaining": "0" } },
      message: "API rate limit exceeded"
    });
    expect(rateLimited.status).toBe(429);
    expect(rateLimited.code).toBe("GITHUB_RATE_LIMITED");

    const notFound = mapGitHubError({ status: 404 }, "commit");
    expect(notFound.status).toBe(404);
    expect(notFound.code).toBe("COMMIT_NOT_FOUND");

    const authErr = mapGitHubError({ status: 401, message: "Bad credentials ghp_secret" });
    expect(authErr.status).toBe(502);
    expect(authErr.message).not.toContain("ghp_secret");

    const timeout = mapGitHubError({ name: "AbortError", message: "Request timeout" });
    expect(timeout.status).toBe(504);
    expect(timeout.code).toBe("GITHUB_TIMEOUT");
  });
});
