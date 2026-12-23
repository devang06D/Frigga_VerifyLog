# VerifyLog System Architecture

## High-Level Architecture

```mermaid
flowchart LR
    U["Browser (React 19 + Vite + Tailwind v4)"] -->|HTTPS / Bearer JWT| API["Express 5 REST API"]
    API --> MW["Helmet + CORS + Rate Limit + Zod"]
    MW --> SVC["Domain Services"]
    SVC --> DB[("MongoDB Atlas (Mongoose)")]
    SVC -. Optional Read-Only .-> GH["GitHub Public API (Octokit)"]
    SVC -. Optional Advisory .-> AI["Google Gemini (@google/genai)"]
```

## Frontend Architecture (`client/src/`)
- **State & Session:**
  - `AuthContext` holds authenticated `user` in React state and keeps the JWT access token strictly in JavaScript memory (`api/axios.jsx`). Refreshing the tab ends the session.
  - `WorkspaceContext` tracks accessible teams, selected team, projects, and user role; stores only non-sensitive team/project IDs in `localStorage` and re-validates them against server responses.
- **API Layer (`client/src/api/`):** `auth.api.js`, `team.api.js`, `project.api.js`, `activity.api.js`, `verification.api.js`, `audit.api.js`, `github.api.js`, `recommendation.api.js`, `analytics.api.js`, `report.api.js`.
- **Routing (`client/src/App.jsx`):** All protected routes are lazy-loaded via `React.lazy` + `<Suspense>` inside `AppLayout` (`Sidebar` + `Navbar` + `Outlet`).

## Backend Architecture (`server/src/`)
- **Middleware Stack:** `helmet()`, `cors({ origin: CLIENT_URL, credentials: true })`, `express.json({ limit: "100kb" })`, `cookieParser()`, general `/api` rate limiter (`300 / 15 min`, excluding `/api/health`), route-specific limiters (`/api/auth`: `20 / 15 min`, `POST .../recommendations`: `15 / 15 min`).
- **Authorization Chain:** `authenticate` (HS256 JWT with issuer/audience checks) → `requireTeamMembership` → `requirePermission(PERMISSIONS.*)` → `requireProjectAccess` → `requireActiveProject` (for mutations).
- **Core Services:**
  - `risk.service.js`: deterministic classification (`low`, `medium`, `high`, `critical`) using category base risk, file-path patterns, and impact indicators.
  - `verificationPolicy.service.js`: dynamic checklist snapshot generation (weights, mandatory/optional checks, evidence flags, minimum coverage threshold).
  - `coverage.service.js`: strict weighted coverage calculator verifying `completed`, `completedBy`, `completedAt`, and required evidence.
  - `verificationWorkflow.service.js` + `approvalGate.service.js`: non-circular submission readiness (simulates `independent_review` without persisting) and final approval gate enforcement.
  - `reviewPolicy.js`: blocks self-review (`reviewerId !== creatorId`) and checks `ACTIVITY_REVIEW` permission.
  - `audit.service.js`: best-effort immutable audit log writer with strict action-based metadata allow-lists.
  - `github.service.js`: SSRF-safe canonical URL/SHA validation and read-only Octokit client.
  - `gemini.service.js` + `recommendation.service.js`: sanitized opt-in advisory prompts, Zod-validated JSON output, SHA-256 context-fingerprint staleness tracking.
  - `analytics.service.js`: MongoDB `$facet` aggregation pipelines with UTC day/week trends and deterministic insights.
  - `report.service.js` + `utils/markdown.js`: bounded in-memory Markdown report generation with HTML/Markdown escaping and path-traversal-safe filenames.

## Core Verification & Approval Flow

```mermaid
flowchart TD
    A["Create Activity"] --> B["Server Risk Classification"]
    B --> C["Generate Verification Policy Snapshot (coverage = 0%)"]
    C --> D["Developer Completes Non-Review Checks + Evidence"]
    D --> E{"Submission Readiness Gate"}
    E -- "Incomplete / Missing Evidence" --> D
    E -- "Eligible (excludes independent_review)" --> F["Status: pending_review"]
    F --> G{"Independent Reviewer Decision"}
    G -- "Self-review or unauthorized" --> H["403 Forbidden"]
    G -- "Rejected" --> I["Status: completed, Outcome: rejected"]
    G -- "Accepted / Modified Accepted" --> J{"Approval Gate + manualChanges check"}
    J -- "Blocked" --> F
    J -- "Passed" --> K["Status: completed, Coverage Updated, Audit Logged"]
```

## Database Entity Relationships

```mermaid
erDiagram
    USER ||--o{ TEAM : "belongs to (members[])"
    TEAM ||--o{ PROJECT : "owns"
    TEAM ||--o{ ACTIVITY : "scopes"
    PROJECT ||--o{ ACTIVITY : "contains"
    USER ||--o{ ACTIVITY : "creates"
    ACTIVITY ||--o{ AUDIT_LOG : "records"
    ACTIVITY ||--o{ RECOMMENDATION : "receives"
    USER ||--o{ AUDIT_LOG : "actor"
    USER ||--o{ RECOMMENDATION : "requestedBy"
```

## Collections & Key Indexes
- **`users`**: `name`, `email` (unique, lowercase), `password` (bcrypt cost 12, `select: false`).
- **`teams`**: `name`, `description`, `owner`, `members[{ user, role, joinedAt }]`. Indexes: `{ "members.user": 1 }`, `{ owner: 1 }`.
- **`projects`**: `name`, `description`, `team`, `createdBy`, `repositoryUrl`, `status` (`active` | `archived`). Indexes: `{ team: 1, name: 1 }` (unique), `{ team: 1, status: 1 }`.
- **`activities`**: `title`, `team`, `project`, `createdBy`, `aiTool`, `customToolName`, `promptSummary`, `aiContribution`, `manualChanges`, `category`, `filesTouched`, `indicators`, `riskAssessment`, `verification`, `coverage`, `status`, `outcome`, `review`, `githubCommit` (optional snapshot), `submittedAt`, `completedAt`, `archived`. Indexes: `{ team: 1, project: 1, createdAt: -1 }`, `{ team: 1, status: 1 }`, `{ team: 1, "riskAssessment.riskLevel": 1 }`, `{ createdBy: 1, createdAt: -1 }`.
- **`auditlogs`**: `team`, `project`, `activity`, `actor`, `actorRole`, `action`, `metadata`, `createdAt` (immutable fields, append-only). Indexes: `{ team: 1, project: 1, createdAt: -1 }`, `{ activity: 1, createdAt: -1 }`.
- **`recommendations`**: `team`, `project`, `activity`, `requestedBy`, `provider`, `model`, `promptVersion`, `contextFingerprint`, `output`, `createdAt`. Indexes: `{ activity: 1, createdAt: -1 }`, `{ team: 1, project: 1, activity: 1 }`.
