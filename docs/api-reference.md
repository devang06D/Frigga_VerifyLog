# VerifyLog API Reference

Base URL: `/api` (local default: `http://localhost:5000/api`)

All protected routes require `Authorization: Bearer <jwt>`. Error responses follow `{ success: false, message, errors?, details?, code? }`.

## Health
| Method | Route | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Returns `{ success, message, timestamp }`. Excluded from general rate limit. |

## Authentication (`/api/auth`)
Rate limit: `20 requests / 15 min` on `/register` and `/login`.

| Method | Route | Auth | Body | Responses |
| --- | --- | --- | --- | --- |
| `POST` | `/auth/register` | Public | `{ name, email, password }` (8+ chars, ≤72 bytes) | `201` `{ user, token }`, `400`, `409` |
| `POST` | `/auth/login` | Public | `{ email, password }` | `200` `{ user, token }`, `400`, `401` |
| `GET` | `/auth/me` | JWT | — | `200` `{ user }`, `401` |

## Teams (`/api/teams`)
| Method | Route | Auth / Role | Body | Responses |
| --- | --- | --- | --- | --- |
| `POST` | `/teams` | JWT | `{ name, description? }` | `201` `{ team }`, `400` |
| `GET` | `/teams` | JWT | — | `200` `{ teams }` (max 100) |
| `GET` | `/teams/:teamId` | Member | — | `200` `{ team, myRole }` (populated members), `400`, `404` |
| `POST` | `/teams/:teamId/members` | Owner | `{ email, role: "developer" \| "reviewer" }` | `201` `{ team }`, `403`, `404`, `409` |
| `PATCH` | `/teams/:teamId/members/:userId` | Owner | `{ role: "developer" \| "reviewer" }` | `200` `{ team }`, `403` (owner protected), `404` |
| `DELETE` | `/teams/:teamId/members/:userId` | Owner | — | `200` `{ team }`, `403` (owner protected), `404` |

## Projects (`/api/teams/:teamId/projects`)
| Method | Route | Permission | Body | Responses |
| --- | --- | --- | --- | --- |
| `POST` | `/` | `project:create` (Owner) | `{ name, description?, repositoryUrl? }` | `201` `{ project }`, `400`, `409` |
| `GET` | `/` | `project:read` | — | `200` `{ projects, count }` (max 100) |
| `GET` | `/:projectId` | `project:read` | — | `200` `{ project }`, `404` |
| `PATCH` | `/:projectId` | `project:update` (Owner) | `{ name?, description?, repositoryUrl?, status?: "active" \| "archived" }` | `200` `{ project }`, `400`, `409` |
| `GET` | `/:projectId/report` | `report:read` | Query: `startDate?`, `endDate?`, `includeArchived?` | `200` Markdown download (`text/markdown`) |

## Activities, Verification, Review & Audit (`/api/teams/:teamId/projects/:projectId/activities`)
| Method | Route | Permission / Rule | Body | Responses |
| --- | --- | --- | --- | --- |
| `POST` | `/` | `activity:create`, active project | `{ title, aiTool, customToolName?, promptSummary, aiContribution?, manualChanges?, category, filesTouched?, indicators? }` | `201` `{ activity }`, `400`, `409` |
| `GET` | `/` | `activity:read` | — | `200` `{ activities, count }` (non-archived, max 100) |
| `GET` | `/:activityId` | `activity:read` | — | `200` `{ activity }`, `404` |
| `PATCH` | `/:activityId` | `activity:update`, creator, active project, `draft`/`in_verification` | Partial activity fields (resets verification) | `200` `{ activity }`, `403`, `409` |
| `PATCH` | `/:activityId/archive` | `activity:update`, creator, active project, not `pending_review` | — | `200` `{ activity }`, `403`, `409` |
| `PATCH` | `/:activityId/checks/:checkId` | `verification:submit`, creator, active project, not `independent_review` | `{ completed, evidence? }` | `200` `{ activity, verificationResult }`, `400`, `403`, `409` |
| `POST` | `/:activityId/submit` | `verification:submit`, creator, active project | `{}` (strict empty object) | `200` `{ activity, readiness }`, `403`, `409` (blockers in `details`) |
| `POST` | `/:activityId/review` | `activity:review` (Owner/Reviewer), non-creator, active project, `pending_review` | `{ outcome: "accepted" \| "modified_accepted" \| "rejected", comments }` (10+ chars) | `200` `{ activity }`, `403`, `409` |
| `GET` | `/:activityId/audit` | `activity:read` | — | `200` `{ logs, count }` (max 100) |
| `GET` | `/:activityId/report` | `report:read` | — | `200` Markdown download (`text/markdown`) |

## GitHub Integration
| Method | Route | Permission / Rule | Body / Query | Responses |
| --- | --- | --- | --- | --- |
| `GET` | `/api/teams/:teamId/projects/:projectId/github/repository` | `project:read` | — | `200` `{ configured, repository }`, `404`, `429`, `502`, `504` |
| `GET` | `/api/teams/:teamId/projects/:projectId/github/commits` | `project:read` | `page=1`, `perPage=20` (max 30) | `200` `{ repository, page, perPage, hasMore, commits }` |
| `GET` | `/api/teams/:teamId/projects/:projectId/github/commits/:sha` | `project:read` | — | `200` `{ commit }` (incl. `changedFiles`) |
| `POST` | `/api/teams/:teamId/projects/:projectId/activities/:activityId/github/commit` | `activity:update`, creator, active project, editable | `{ sha, syncFiles?: boolean }` | `200` `{ activity, verificationReset, filesSynced }` |

## Gemini AI Recommendations
Rate limit on `POST`: `15 requests / 15 min`.

| Method | Route | Permission | Body | Responses |
| --- | --- | --- | --- | --- |
| `GET` | `.../activities/:activityId/recommendations` | `activity:read` | — | `200` `{ configured, model, recommendation }` |
| `POST` | `.../activities/:activityId/recommendations` | `activity:read` | `{ forceRefresh?: boolean }` | `201` (generated) / `200` (cached), `429`, `502`, `503` (missing key), `504` |

## Analytics & AI Usage Reports (`/api/teams/:teamId`)
All require `report:read`. Query filters: `projectId`, `startDate`, `endDate` (max 366 days, UTC), `aiTool`, `category`, `riskLevel`, `status`, `outcome`, `includeArchived` (`true`/`false`), `interval` (`day`/`week`).

| Method | Route | Body | Responses |
| --- | --- | --- | --- |
| `GET` | `/analytics/overview` | — | `200` `{ scope, coverageNote, metrics }` |
| `GET` | `/analytics/trends` | — | `200` `{ scope, interval, series, notes }` |
| `GET` | `/analytics/insights` | — | `200` `{ scope, insights }` |
| `POST` | `/reports/ai-usage` | `{ activityIds (1-50), title?, notes? }` | `200` Markdown download (`text/markdown`) |

See [`verifylog.postman_collection.json`](./verifylog.postman_collection.json) for importable request templates.
