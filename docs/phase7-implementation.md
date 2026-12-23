# Phase 7 Implementation Summary — GitHub & Gemini Integrations

## Overview

Phase 7 extends VerifyLog with two optional, gracefully degrading external integrations:
1. **Public GitHub repository integration** (`@octokit/rest` v22.0.1) for read-only repository metadata, commit browsing, changed-file inspection, and verified commit association snapshots on AI activities.
2. **Gemini AI verification recommendation assistant** (`@google/genai` v3.12.0) providing advisory, schema-validated testing, risk, edge-case, security, and evidence recommendations without overriding deterministic verification policies.

Core VerifyLog authentication, RBAC, risk classification, coverage calculation, approval gates, and audit logging remain authoritative and fully functional when either external provider is unconfigured, rate-limited, or unavailable.

## GitHub Integration Architecture

### Backend Modules
- [github.service.js](file:///d:/VerifyLog/server/src/services/github.service.js)
  - Strict canonical URL validation (`parseGithubRepositoryUrl`): HTTPS only, exact `github.com` host, no embedded credentials, no query strings or fragments, strict owner/repo syntax, rejects `.git` and traversal/extra paths.
  - Strict SHA validation (`isValidCommitSha`: 7–40 hex characters).
  - Constructs Octokit API calls strictly from validated `{ owner, repo }` identifiers (never fetches user-supplied URLs directly, preventing SSRF).
  - Optional server-side `GITHUB_TOKEN` (never returned to the frontend or logged).
  - 10-second request timeout and normalized error mapping (`429` rate limit, `404` missing/private repo or commit, `401` invalid server token, `504` timeout, `502` upstream unavailable).
  - Strips unnecessary raw payloads, patch contents, and author email addresses.
- [github.validator.js](file:///d:/VerifyLog/server/src/validators/github.validator.js): strict Zod validator `linkCommitSchema` (`{ sha, syncFiles? }`).
- [github.controller.js](file:///d:/VerifyLog/server/src/controllers/github.controller.js): repository metadata, paginated commit history (default 20, max 30 per page), commit details + changed-file snapshot, and `linkActivityCommit`.
- [github.routes.js](file:///d:/VerifyLog/server/src/routes/github.routes.js): mounted at `/api/teams/:teamId/projects/:projectId/github`.

### Activity-Commit Association Rules
- `Activity.githubCommit` is an optional backward-compatible subdocument storing `repositoryFullName`, `repositoryUrl`, `sha`, `message`, `url`, `authorName`, `committedAt`, `changedFiles` (max 100), `linkedAt`, and `linkedBy`.
- Existing activities without `githubCommit` default to `null` and continue working unchanged.
- Linking always fetches authoritative commit data from GitHub for the parent project's configured repository URL (client-submitted commit metadata is never accepted).
- Enforces active project, team membership, project isolation, creator-only mutation, non-archived activity, and `draft`/`in_verification` lifecycle states.
- When `syncFiles: true` adds new paths to `filesTouched`, the server runs `resetActivityVerification(activity)` to recalculate risk and reset coverage to `0%`.
- Records `github.commit_linked` audit events.

## Gemini AI Integration Architecture

### Backend Modules
- [gemini.service.js](file:///d:/VerifyLog/server/src/services/gemini.service.js)
  - Uses `@google/genai` `GoogleGenAI` and `Type` response schema with `responseMimeType: "application/json"`.
  - Reads `GEMINI_API_KEY` and `GEMINI_MODEL` (default: `gemini-2.5-flash`) exclusively on the server.
  - **Input minimization & sanitization** (`sanitizeTextForAi`, `buildSanitizedContext`): redacts Bearer tokens, JWTs, API keys, DB URIs, password/secret assignments, and email addresses; caps lengths; never sends source code, env contents, headers, or customer PII.
  - **Prompt injection defense**: wraps untrusted activity/commit fields inside `<untrusted_activity_data>` tags with system instructions prohibiting instruction overrides, approvals, or numerical trust/correctness scores.
  - 20-second timeout wrapper and strict Zod validation (`recommendationOutputSchema`) enforcing field lengths and array bounds.
- [recommendation.service.js](file:///d:/VerifyLog/server/src/services/recommendation.service.js): deterministic SHA-256 `contextFingerprint` over risk-relevant and content fields (including `githubCommit.sha`) so recommendations become visibly stale after edits or commit changes.
- [Recommendation.js](file:///d:/VerifyLog/server/src/models/Recommendation.js): stores recommendation snapshots separately from `Activity` (`team`, `project`, `activity`, `requestedBy`, `provider`, `model`, `promptVersion`, `contextFingerprint`, `output`, `createdAt`).
- [recommendation.controller.js](file:///d:/VerifyLog/server/src/controllers/recommendation.controller.js): `GET` returns latest recommendation, `stale` status, and `{ configured, model }`; `POST` reuses fresh cached results unless `forceRefresh: true` or stale, never modifies `coverage`/`status`/`outcome`/`verification`, and logs `ai.recommendation_generated`.
- Rate limited on `POST .../recommendations` via `express-rate-limit` (15 requests per 15 minutes).

## New API Endpoints

### GitHub
- `GET /api/teams/:teamId/projects/:projectId/github/repository`
- `GET /api/teams/:teamId/projects/:projectId/github/commits?page=1&perPage=20`
- `GET /api/teams/:teamId/projects/:projectId/github/commits/:sha`
- `POST /api/teams/:teamId/projects/:projectId/activities/:activityId/github/commit`

### Gemini Recommendations
- `GET /api/teams/:teamId/projects/:projectId/activities/:activityId/recommendations`
- `POST /api/teams/:teamId/projects/:projectId/activities/:activityId/recommendations`

## Environment Variables (`server/.env.example`)
- `GITHUB_TOKEN` (optional): increases GitHub API rate limits for public repos.
- `GEMINI_API_KEY` (optional): enables Gemini verification recommendations; when omitted, `POST` returns HTTP `503` (`GEMINI_NOT_CONFIGURED`) and core workflows continue normally.
- `GEMINI_MODEL` (optional): defaults to `gemini-2.5-flash`.

## Frontend Integration
- API modules: [github.api.js](file:///d:/VerifyLog/client/src/api/github.api.js), [recommendation.api.js](file:///d:/VerifyLog/client/src/api/recommendation.api.js)
- Components: [RepositoryCard.jsx](file:///d:/VerifyLog/client/src/components/github/RepositoryCard.jsx), [CommitList.jsx](file:///d:/VerifyLog/client/src/components/github/CommitList.jsx), [CommitDetails.jsx](file:///d:/VerifyLog/client/src/components/github/CommitDetails.jsx), [CommitSelector.jsx](file:///d:/VerifyLog/client/src/components/github/CommitSelector.jsx), [CommitReferenceCard.jsx](file:///d:/VerifyLog/client/src/components/github/CommitReferenceCard.jsx), [AiRecommendationsPanel.jsx](file:///d:/VerifyLog/client/src/components/verification/AiRecommendationsPanel.jsx)
- Integrated into [ProjectDetail.jsx](file:///d:/VerifyLog/client/src/pages/projects/ProjectDetail.jsx), [ActivityDetail.jsx](file:///d:/VerifyLog/client/src/pages/activities/ActivityDetail.jsx), [NewActivity.jsx](file:///d:/VerifyLog/client/src/pages/activities/NewActivity.jsx), and [EditActivity.jsx](file:///d:/VerifyLog/client/src/pages/activities/EditActivity.jsx).
- Added icons and labels for `github.commit_linked` and `ai.recommendation_generated` in [AuditTimeline.jsx](file:///d:/VerifyLog/client/src/components/audit/AuditTimeline.jsx) and [constants.js](file:///d:/VerifyLog/client/src/config/constants.js).

## Verification & Test Results

### Automated (Mocked External Providers)
- **Backend tests** (`cd server && npm test`): **PASS** — `18 passed (18)`, `211 passed (211)` (including 28 new Phase 7 tests across `github.service.test.js`, `gemini.service.test.js`, and `phase7.integration.test.js`).
- **Frontend unit tests** (`cd client && node --test tests/utils.test.mjs`): **PASS** — `9/9 passed`.
- **Frontend lint** (`cd client && npm run lint`): **PASS** — `0 errors, 0 warnings`.
- **Frontend production build** (`cd client && npm run build`): **PASS** — built in 2.55s (`dist/assets/index-UoGa81fL.js`, `1,025.24 kB`).

### Live External Integration Status
- **GitHub live API smoke test**: **Not executed** in this sandboxed environment (no outbound network access).
- **Gemini live API smoke test**: **Not executed** in this sandboxed environment (no outbound network access / API key not inspected).
- Mocked tests verify parsing, validation, sanitization, authorization, caching, staleness, and error mapping, **not** live external connectivity.

## Known Limitations
- Public GitHub repositories only (no OAuth, private repos, or webhooks).
- Changed-file snapshots are capped at 100 files per commit; full patches/source code are intentionally not stored.
- AI recommendations are advisory only and never automatically complete verification checks or generate test evidence.
- Vite emits a chunk-size advisory (>500 kB single bundle) due to Recharts and Lucide; route-level lazy loading is a future optimization.
