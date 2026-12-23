<!-- ===================================================== -->
<!--                     PROJECT HEADER                    -->
<!-- ===================================================== -->

<h1 align="center">
  🛡️ VerifyLog
</h1>

<h3 align="center">
  AI-Assisted Development. Human-Verified Decisions.
</h3>

<p align="center">
  A risk-based AI-assisted software development verification
  and governance platform built to bring accountability,
  transparency, and structured human oversight to modern
  engineering workflows.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/Node.js-Backend-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Express.js-5-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/MongoDB-Database-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Authentication-JWT-8B5CF6?style=flat-square&logo=jsonwebtokens" alt="JWT" />
  <img src="https://img.shields.io/badge/Validation-Zod-3068B7?style=flat-square&logo=zod" alt="Zod" />
  <img src="https://img.shields.io/badge/Testing-Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white" alt="Vitest" />
  <img src="https://img.shields.io/badge/Architecture-MERN-14B8A6?style=flat-square" alt="MERN Stack" />
</p>

<p align="center">
  <a href="#project-overview">Overview</a> •
  <a href="#application-preview">Preview</a> •
  <a href="#key-features">Features</a> •
  <a href="#system-architecture">Architecture</a> •
  <a href="#getting-started">Installation</a> •
  <a href="#testing--quality-assurance">Testing</a> •
  <a href="#documentation">Documentation</a>
</p>

---

<p align="center">
  <strong>
    Track AI Usage · Classify Risk · Verify Changes ·
    Enable Human Review · Maintain Accountability
  </strong>
</p>

> Developed for the **Software Developer Intern Assessment at Frigga Cloud Labs**.
>
> **Repository:** [Frigga VerifyLog](https://github.com/devang06D/Frigga_VerifyLog)
>
> **Live Deployment & Demo Video:** Pending publication.
> Current submission status is documented in the
> [Submission Checklist](./docs/submission-checklist.md).

---

## Project Overview

VerifyLog is a full-stack AI-assisted software development
governance platform designed to help engineering teams manage,
verify, and document AI-generated contributions through
structured, risk-aware workflows.

As AI coding assistants become increasingly integrated into
software engineering, organizations need mechanisms to ensure
that AI-assisted changes are reviewed, tested, documented,
and accepted responsibly.

VerifyLog addresses this challenge through a centralized
verification lifecycle combining:

- AI-assisted activity tracking.
- Deterministic risk classification.
- Dynamic verification policies.
- Evidence-based verification coverage.
- Independent human review.
- Traceable audit histories.
- Engineering analytics.
- Portable verification and AI usage disclosure reports.

Rather than assuming AI-generated code is inherently
trustworthy, VerifyLog emphasizes **human accountability,
evidence-based verification, and transparent engineering
decisions**.

> VerifyLog supports structured software governance.
> It does not guarantee software correctness, security,
> or AI-generated code reliability.

---

## Application Preview

### Owner Dashboard

The Owner Dashboard provides a centralized overview of
engineering activities, verification coverage, risk distribution,
review status, and project-level governance metrics.

<p align="center">
  <img
    src="./assets/screenshots/owner-dashboard.webp"
    alt="VerifyLog Owner Dashboard"
    width="100%"
  />
</p>

<p align="center">
  <sub>
    Workspace-level governance, risk monitoring,
    activity management, and verification metrics.
  </sub>
</p>

### Owner Analytics

The analytics dashboard provides visibility into verification
coverage, AI tool usage, recent engineering activities,
and verification progress.

<p align="center">
  <img
    src="./assets/screenshots/owner-analytics.webp"
    alt="VerifyLog Owner Analytics"
    width="100%"
  />
</p>

<p align="center">
  <sub>
    Verification coverage by creation date,
    AI assistant usage, and recent activity records.
  </sub>
</p>

### AI Activity Management

Engineering activities are centrally recorded and managed
with associated AI tools, risk classifications,
verification coverage, and lifecycle statuses.

<p align="center">
  <img
    src="./assets/screenshots/owner-ai.activities.webp"
    alt="VerifyLog AI Activity Management"
    width="100%"
  />
</p>

<p align="center">
  <sub>
    Centralized tracking of AI-assisted software
    development contributions.
  </sub>
</p>

### Developer / Reviewer Workspace

VerifyLog provides role-dependent interfaces based on the
authenticated user's assigned workspace permissions.

<p align="center">
  <img
    src="./assets/screenshots/developer-dashboard.webp"
    alt="VerifyLog Role-Based Workspace Dashboard"
    width="100%"
  />
</p>

<p align="center">
  <sub>
    Role-dependent dashboard demonstrating scoped access
    to engineering and verification information.
  </sub>
</p>

### Developer / Reviewer Analytics

Authorized workspace members can monitor verification
progress, AI tool usage, and recent activities within
their permitted workspace scope.

<p align="center">
  <img
    src="./assets/screenshots/dev-analytics.webp"
    alt="VerifyLog Role-Based Analytics"
    width="100%"
  />
</p>

<p align="center">
  <sub>
    Engineering analytics and verification progress
    within the authorized workspace.
  </sub>
</p>

### Reports & Documentation

VerifyLog supports portable Markdown reports for documenting
verification evidence, engineering decisions, and AI usage.

<p align="center">
  <img
    src="./assets/screenshots/report.webp"
    alt="VerifyLog Reports Interface"
    width="100%"
  />
</p>

<p align="center">
  <sub>
    Structured reporting and export capabilities
    for engineering accountability.
  </sub>
</p>

> Application screenshots represent demonstration records.
> Verification coverage measures completion of required
> verification checks, not AI correctness or trustworthiness.

---

## Problem Statement

AI coding assistants significantly accelerate software
development. However, their contributions are frequently
accepted without consistent verification, documented manual
corrections, independent review, or traceable supporting
evidence.

This introduces several engineering challenges:

| Challenge | Engineering Impact |
| :--- | :--- |
| Untracked AI-generated contributions | Limited accountability and traceability |
| Inconsistent verification practices | Increased risk of undetected implementation defects |
| Lack of risk classification | Critical changes may receive insufficient review |
| Missing human approval mechanisms | AI-assisted changes may be accepted prematurely |
| Inadequate documentation | Difficulties during audits and engineering reviews |
| Limited visibility into AI usage | Poor understanding of verification bottlenecks |

Engineering teams require a lightweight governance mechanism
that records how AI was used, evaluates associated risks,
and verifies changes before acceptance.

---

## Proposed Solution

VerifyLog introduces a structured governance lifecycle
for AI-assisted software development.

Every AI-assisted contribution is represented as a scoped
activity within an engineering team and project.

The platform enables teams to:

1. Record AI-assisted contributions, prompt summaries,
   manual modifications, affected files, and risk indicators.

2. Automatically calculate risk using a deterministic
   server-side classification engine.

3. Generate risk-dependent mandatory and optional
   verification requirements.

4. Collect supporting evidence and calculate weighted
   verification coverage.

5. Enforce independent human review while preventing
   self-review.

6. Record final engineering decisions and maintain
   traceable audit histories.

7. Analyze verification bottlenecks and export
   portable reports.

The result is a structured, evidence-driven workflow
that encourages responsible AI-assisted engineering.

---

## Key Features

| Feature | Description |
| :--- | :--- |
| **Authentication & Authorization** | JWT-based authentication, password hashing, and role-based access control |
| **Multi-Tenant Workspaces** | Isolated engineering teams, projects, activities, and member permissions |
| **Risk Classification Engine** | Deterministic server-side risk classification using categories, affected files, and impact indicators |
| **Dynamic Verification Policies** | Risk-dependent mandatory and optional verification requirements |
| **Weighted Verification Coverage** | Evidence-based progress calculation using weighted checks and exact integer-math thresholds |
| **Independent Human Review** | Separate reviewer workflows with server-enforced self-review prevention |
| **Audit Trail** | Traceable activity events with immutable fields and restricted metadata |
| **GitHub Integration** | Optional read-only public repository and commit traceability |
| **Gemini Recommendations** | Optional AI-assisted advisory verification recommendations |
| **Engineering Analytics** | Risk distribution, lifecycle metrics, coverage trends, and AI usage insights |
| **Markdown Reports** | Portable individual activity, project verification, and AI usage disclosure reports |
| **Project Management** | Project configuration, member management, archiving, and restoration |

---

## What Makes VerifyLog Different?

VerifyLog is not simply a task management application
or an AI activity logger.

Its architecture focuses on enforcing actual software
governance invariants.

### Deterministic Risk Classification

Risk levels and scores are calculated on the server
using predefined classification policies.

Users cannot manually override the calculated risk
level or risk score.

### Evidence-Based Verification

Verification requirements are dynamically generated
according to the classified risk level.

Mandatory checks require supporting evidence, and
weighted verification coverage must satisfy the
corresponding policy threshold.

### Independent Human Oversight

The platform separates activity creation from
independent review.

Server-side validation prevents an activity creator
from reviewing their own contribution.

### Non-Circular Approval Gates

Submission readiness and final approval requirements
are evaluated separately to avoid circular dependencies
between verification completion and human review.

### Traceable Engineering Decisions

Audit events, review outcomes, manual modifications,
and supporting evidence provide a structured record
of engineering decisions.

### Optional AI Assistance

Gemini recommendations are advisory and opt-in.

AI-generated recommendations do not replace deterministic
risk classification, mandatory verification requirements,
or independent human approval.

### Transparent AI Usage

AI usage disclosure reports preserve the actual identity
of the tools used.

Non-Code0 tools are never relabeled as Code0.

---

## Verification Workflow

```mermaid
flowchart TD
    A["Record AI-Assisted Activity"] --> B["Server-Side Risk Classification"]
    B --> C["Generate Verification Policy"]
    C --> D["Perform Verification Checks"]
    D --> E["Record Supporting Evidence"]
    E --> F{"Submission Requirements Satisfied?"}

    F -->|No| D
    F -->|Yes| G["Submit for Independent Review"]

    G --> H{"Reviewer Is Independent?"}
    H -->|No| I["Block Self-Review"]
    H -->|Yes| J["Evaluate Evidence and Changes"]

    J --> K{"Review Decision"}

    K --> L["Accepted"]
    K --> M["Modified and Accepted"]
    K --> N["Rejected"]

    L --> O["Record Final Outcome"]
    M --> O
    N --> O

    O --> P["Audit Trail and Analytics"]

    classDef primary fill:#0f766e,stroke:#14b8a6,color:#ffffff
    classDef decision fill:#1e293b,stroke:#64748b,color:#ffffff
    classDef accepted fill:#166534,stroke:#22c55e,color:#ffffff
    classDef rejected fill:#991b1b,stroke:#ef4444,color:#ffffff

    class A,B,C,D,E,G,J,O,P primary
    class F,H,K decision
    class L,M accepted
    class I,N rejected
```

The diagram represents the independent-review workflow
at a conceptual level.

Detailed verification policies, lifecycle transitions,
and approval requirements are documented in the
[Architecture Documentation](./docs/architecture.md).

---

## Risk Classification & Verification Engine

VerifyLog uses a deterministic risk classification engine
to evaluate AI-assisted software development activities.

Risk classification is based on:

- Activity category.
- Category-specific base risk.
- Affected file-path patterns.
- Engineering impact indicators.
- Applicable risk classification policy.

The classification engine uses:

```text
policyVersion: "1.0.0"
```

### Risk Levels

| Risk Level | Verification Threshold |
| :--- | :---: |
| 🟢 Low | 60% |
| 🔵 Medium | 75% |
| 🟠 High | 85% |
| 🔴 Critical | 100% |

### Weighted Verification Coverage

Verification coverage is calculated using the weights
assigned to verification requirements.

Conceptually:

```text
Verification Coverage (%) =
    (Completed Verification Weight / Total Verification Weight) × 100
```

The implementation uses exact integer-math threshold
checks to avoid floating-point comparison inconsistencies.

Meeting the numerical coverage threshold alone does
not bypass mandatory verification requirements or
applicable review gates.

> Verification coverage represents completion of
> verification requirements. It is not a probability
> of correctness, a security score, or a measure of
> AI reliability.

---

## Role-Based Access Control

VerifyLog supports team-scoped roles that separate
workspace administration, engineering contributions,
and independent review responsibilities.

| Role | Primary Responsibility |
| :--- | :--- |
| **Owner** | Workspace administration, project configuration, team management, and governance oversight |
| **Developer** | Recording AI-assisted activities, documenting changes, collecting verification evidence, and submitting contributions for review |
| **Reviewer** | Independently evaluating verification evidence and making authorized review decisions |

Authorization is enforced on the backend rather than
relying exclusively on frontend visibility.

The platform implements:

- Team-scoped authorization.
- Project-scoped resource access.
- Role-based API permissions.
- Owner protection during member management.
- Independent reviewer validation.
- Server-side self-review prevention.

Detailed endpoint-specific permissions are available
in the [API Reference](./docs/api-reference.md).

---

## System Architecture

VerifyLog follows a layered MERN architecture that
separates presentation, application logic, governance
services, data persistence, and optional external
integrations.

```mermaid
flowchart TB
    U["Engineering Team Members"]

    subgraph CLIENT["Presentation Layer"]
        UI["React 19 Application"]
        ROUTER["React Router"]
        DASH["Dashboard and Analytics"]
        STATE["Authentication and Application State"]
    end

    subgraph SERVER["Application Layer"]
        API["Express 5 REST API"]
        AUTH["Authentication and Authorization"]
        VALID["Request Validation"]
        CTRL["Controllers and Application Logic"]
    end

    subgraph GOVERNANCE["Governance Services"]
        RISK["Risk Classification Engine"]
        VERIFY["Verification Policy Engine"]
        REVIEW["Independent Review Workflow"]
        AUDIT["Audit Logging"]
        ANALYTICS["Analytics and Reporting"]
    end

    subgraph DATABASE["Persistence Layer"]
        ODM["Mongoose"]
        DB[("MongoDB")]
    end

    subgraph EXTERNAL["Optional Integrations"]
        GH["GitHub REST API"]
        GEM["Google Gemini API"]
    end

    U --> UI
    UI --> ROUTER
    UI --> DASH
    UI --> STATE

    UI -->|"REST API / JWT"| API

    API --> AUTH
    AUTH --> VALID
    VALID --> CTRL

    CTRL --> RISK
    CTRL --> VERIFY
    CTRL --> REVIEW
    CTRL --> AUDIT
    CTRL --> ANALYTICS

    RISK --> ODM
    VERIFY --> ODM
    REVIEW --> ODM
    AUDIT --> ODM
    ANALYTICS --> ODM

    ODM --> DB

    CTRL -.-> GH
    CTRL -.-> GEM

    classDef client fill:#0f766e,stroke:#14b8a6,color:#ffffff
    classDef server fill:#1e3a5f,stroke:#60a5fa,color:#ffffff
    classDef service fill:#312e81,stroke:#818cf8,color:#ffffff
    classDef database fill:#14532d,stroke:#22c55e,color:#ffffff
    classDef external fill:#334155,stroke:#94a3b8,color:#ffffff

    class UI,ROUTER,DASH,STATE client
    class API,AUTH,VALID,CTRL server
    class RISK,VERIFY,REVIEW,AUDIT,ANALYTICS service
    class ODM,DB database
    class GH,GEM external
```

This diagram provides a conceptual view of the
application architecture.

For detailed system architecture, verification flow,
and entity-relationship diagrams, refer to:

[Architecture Documentation](./docs/architecture.md)

---

## Database Design

VerifyLog uses MongoDB for document-oriented persistence
and Mongoose for schema modeling and database operations.

### Core Collections

| Collection | Purpose |
| :--- | :--- |
| `users` | User identity and authentication information |
| `teams` | Engineering workspaces and team membership |
| `projects` | Project configuration and workspace association |
| `activities` | AI-assisted contributions, verification evidence, risk classification, and review outcomes |
| `auditlogs` | Traceable engineering and governance events |
| `recommendations` | Optional Gemini-generated verification recommendations |

The database architecture supports team and project
isolation, structured activity lifecycle management,
and traceable verification records.

Detailed relationships and schema architecture are
documented in the
[Architecture Documentation](./docs/architecture.md).

---

## Technology Stack

### Frontend

<p>
  <img
    src="https://skillicons.dev/icons?i=react,vite,tailwind,js"
    alt="Frontend Technologies"
  />
</p>

| Technology | Purpose |
| :--- | :--- |
| React 19 | Component-based user interface |
| Vite 8 | Development tooling and production bundling |
| Tailwind CSS v4 | Responsive interface styling |
| React Router v7 | Client-side routing |
| Axios | HTTP communication |
| Recharts | Dashboard and analytics visualization |
| Lucide React | Interface iconography |
| React Hot Toast | User notifications |
| clsx | Conditional class composition |
| tailwind-merge | Tailwind utility class merging |

### Backend

<p>
  <img
    src="https://skillicons.dev/icons?i=nodejs,express,mongodb"
    alt="Backend Technologies"
  />
</p>

| Technology | Purpose |
| :--- | :--- |
| Node.js | JavaScript runtime |
| Express 5 | REST API framework |
| MongoDB / MongoDB Atlas | Document-oriented database |
| Mongoose 9 | Schema modeling and database operations |
| jsonwebtoken | JWT authentication |
| bcryptjs | Password hashing |
| Zod 4 | Schema-based input validation |
| Helmet | HTTP security headers |
| express-rate-limit | Request rate limiting |
| cookie-parser | Cookie parsing middleware |
| CORS | Cross-origin request configuration |

### External Integrations

| Integration | Purpose |
| :--- | :--- |
| `@octokit/rest` v22.0.1 | Optional GitHub repository and commit traceability |
| `@google/genai` v3.12.0 | Optional advisory Gemini verification recommendations |

### Testing & Development Tools

<p>
  <img
    src="https://skillicons.dev/icons?i=git,github,postman,vscode"
    alt="Development Tools"
  />
</p>

| Tool | Purpose |
| :--- | :--- |
| Vitest 5 | Backend automated testing |
| Supertest 7 | HTTP API testing |
| Node.js `node:test` | Frontend utility testing |
| ESLint 10 | Static code analysis |
| Git & GitHub | Version control and source management |
| Postman | API exploration and validation |

---

## Project Structure

```text
Frigga_VerifyLog/
│
├── assets/
│   └── screenshots/
│       ├── developer-dashboard.webp
│       ├── dev-analytics.webp
│       ├── owner-dashboard.webp
│       ├── owner-analytics.webp
│       ├── owner-ai.activities.webp
│       └── report.webp
│
├── client/                         # React frontend
│   ├── src/
│   ├── tests/
│   ├── .env.example
│   └── package.json
│
├── server/                         # Express backend
│   ├── scripts/
│   │   └── seedDemo.js
│   ├── .env.example
│   └── package.json
│
├── docs/                           # Technical documentation
│   ├── architecture.md
│   ├── api-reference.md
│   ├── analytics-metric-definitions.md
│   ├── deployment.md
│   ├── test-plan.md
│   ├── security-review.md
│   ├── phase9-quality-report.md
│   ├── known-limitations.md
│   ├── ai-usage.md
│   ├── code0-issues.md
│   ├── demo-script.md
│   ├── interview-preparation.md
│   ├── submission-checklist.md
│   └── verifylog.postman_collection.json
│
├── .gitignore
├── render.yaml
└── README.md
```

The structure above highlights the principal application
directories, documentation, configuration files,
and presentation assets.

---

## GitHub Integration

VerifyLog provides an optional read-only GitHub integration
for connecting AI-assisted development activities with
publicly accessible repository commits.

Supported capabilities include:

- Public repository metadata retrieval.
- Canonical GitHub repository URL validation.
- Commit SHA validation.
- Paginated commit history.
- Changed-file snapshots.
- Server-verified commit linking.
- Automatic verification reset when `syncFiles`
  changes the activity's `filesTouched` context.

The integration uses `@octokit/rest` and supports an
optional server-side GitHub token for increased API
rate limits.

Security controls include canonical URL and SHA
validation designed to mitigate SSRF-related risks.

Private repository access and GitHub write operations
are outside the current implementation scope.

---

## Gemini Verification Assistant

VerifyLog includes an optional, opt-in Gemini integration
that generates advisory verification recommendations.

The integration incorporates:

- Sanitized and minimized prompt context.
- Prompt-injection delimiting.
- Structured JSON responses.
- Zod-based response validation.
- Recommendation caching.
- SHA-256 context fingerprinting.
- Recommendation staleness tracking.

Gemini recommendations assist engineering teams in
identifying possible verification considerations.

They do not override:

- Deterministic risk classification.
- Mandatory verification policies.
- Verification thresholds.
- Independent human review.
- Final engineering decisions.

The integration requires a valid `GEMINI_API_KEY`.

The recommendation endpoint returns HTTP `503` when
the integration is not configured.

---

## Analytics & Engineering Insights

VerifyLog provides engineering visibility through
project-scoped and workspace-scoped analytics.

### Available Metrics

| Metric | Description |
| :--- | :--- |
| Total AI Activities | Number of recorded active AI-assisted contributions |
| Average Verification Coverage | Average completion of applicable verification requirements |
| Risk Distribution | Distribution across low, medium, high, and critical risk levels |
| Pending Reviews | Activities awaiting independent review |
| Activity Status Distribution | Current activity lifecycle stages |
| Review Outcomes | Accepted, modified and accepted, and rejected decisions |
| AI Tool Usage | Distribution of AI assistants across recorded activities |
| Verification Coverage by Creation Date | Current verification coverage grouped by activity creation date |

The analytics implementation uses MongoDB `$facet`
aggregation pipelines, UTC time-series processing,
and deterministic engineering insights with sample sizes.

Time-series gaps are handled without fabricating
observations.

> Historical point-in-time verification snapshots are
> not currently persisted. Creation-date coverage charts
> represent current coverage grouped by creation date
> rather than historical changes in coverage.

For exact metric definitions, refer to:

[Analytics Metric Definitions](./docs/analytics-metric-definitions.md)

---

## Reports & Audit Trail

VerifyLog supports portable Markdown report generation
for documenting engineering activities and AI usage.

### Supported Reports

| Report | Purpose |
| :--- | :--- |
| Individual Activity Report | Documents an activity's risk, verification evidence, and review outcome |
| Project Verification Report | Summarizes project-level verification information |
| AI Usage Disclosure Report | Transparently records AI assistant usage and related engineering contributions |

Report generation incorporates:

- In-memory Markdown generation.
- HTML and Markdown escaping.
- Dynamic code fences.
- A 512 KB report size limit.
- Path-traversal-safe filenames.

Audit events use immutable-field constraints and
strict metadata allow-lists.

Audit writes are currently best-effort rather than
transactional across multiple MongoDB documents.

This limitation is documented in the
[Known Limitations](./docs/known-limitations.md).

---

## Getting Started

### Prerequisites

Before running VerifyLog locally, ensure the following
are available:

| Requirement | Details |
| :--- | :--- |
| Node.js | Node.js 24 recommended; original minimum target is Node.js 20+ |
| npm | Compatible with the installed Node.js version |
| MongoDB | MongoDB Atlas connection URI or a local MongoDB instance |
| Git | Required to clone the repository |

The application has been verified with Node.js 24
according to the recorded project documentation.

Node.js 24 is recommended to avoid compatibility issues
with newer frontend and backend dependencies.

Optional requirements:

- GitHub personal access token for increased public
  API rate limits.
- Gemini API key for advisory verification recommendations.

Neither optional integration is required for the
core governance workflow.

### 1. Clone the Repository

```bash
git clone https://github.com/devang06D/Frigga_VerifyLog.git

cd Frigga_VerifyLog
```

### 2. Configure the Backend

Open a terminal from the repository root:

```bash
cd server

npm ci
```

Create the backend environment configuration.

**Windows PowerShell**

```powershell
Copy-Item .env.example .env
```

**Linux / macOS**

```bash
cp .env.example .env
```

Open `server/.env` and configure the required variables:

```env
PORT=5000
NODE_ENV=development

MONGODB_URI=your_mongodb_connection_string

JWT_SECRET=replace_with_a_secure_random_secret
JWT_EXPIRES_IN=1h

CLIENT_URL=http://localhost:5173
```

The JWT secret must contain at least 32 characters.
Use a securely generated random value rather than
the example placeholder.

Optional integration configuration:

```env
CUSTOM_DNS_SERVERS=

GITHUB_TOKEN=

GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
```

Start the backend development server:

```bash
npm run dev
```

The backend API is available at:

```text
http://localhost:5000
```

Health check:

```text
http://localhost:5000/api/health
```

### 3. Configure the Frontend

Open a second terminal from the repository root:

```bash
cd client

npm ci
```

Create the frontend environment configuration.

**Windows PowerShell**

```powershell
Copy-Item .env.example .env
```

**Linux / macOS**

```bash
cp .env.example .env
```

Configure `client/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend development server:

```bash
npm run dev
```

Open the application in your browser:

```text
http://localhost:5173
```

### 4. Optional Development Demo Data

VerifyLog includes a non-destructive development-only
demo seeding script.

Run the following commands from the repository root.

**Windows PowerShell**

```powershell
cd server

$env:ALLOW_DEMO_SEED="true"
$env:DEMO_USER_PASSWORD="ReplaceWithYourStrongLocalPassword"

node scripts/seedDemo.js --confirm-dev-seed
```

**Linux / macOS**

```bash
cd server

export ALLOW_DEMO_SEED="true"
export DEMO_USER_PASSWORD="ReplaceWithYourStrongLocalPassword"

node scripts/seedDemo.js --confirm-dev-seed
```

The demo seeding script:

- Requires explicit development seeding confirmation.
- Refuses to execute when `NODE_ENV=production`.
- Does not delete existing records.

Use demonstration data only in an appropriate
development environment.

---

## Environment Variables

### Backend Configuration

File: `server/.env`

| Variable | Required | Description |
| :--- | :---: | :--- |
| `PORT` | No | Backend API port; defaults to `5000` |
| `NODE_ENV` | Recommended | Application environment |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Secure random secret with a minimum of 32 characters |
| `JWT_EXPIRES_IN` | No | JWT expiration duration; defaults to `1h` |
| `CLIENT_URL` | Yes | Allowed frontend CORS origin |
| `CUSTOM_DNS_SERVERS` | No | Optional comma-separated DNS server override |
| `GITHUB_TOKEN` | No | Server-side token for increased GitHub API rate limits |
| `GEMINI_API_KEY` | No | Enables optional Gemini recommendations |
| `GEMINI_MODEL` | No | Defaults to `gemini-2.5-flash` |

### Frontend Configuration

File: `client/.env`

| Variable | Required | Description |
| :--- | :---: | :--- |
| `VITE_API_URL` | No | Backend API base URL; defaults to `http://localhost:5000/api` |

> Never commit actual `.env` files, MongoDB credentials,
> JWT secrets, GitHub tokens, or Gemini API keys
> to version control.

---

## API Documentation

VerifyLog exposes a REST API for authentication,
workspace management, project management, AI activity
tracking, verification, independent reviews, analytics,
reporting, and optional integrations.

The complete API documentation includes:

- Endpoint definitions.
- Request methods.
- Authentication requirements.
- Role-based permissions.
- Request payloads.
- Response structures.
- Error handling.

### API Reference

[View Complete API Documentation](./docs/api-reference.md)

### Postman Collection

[View Postman Collection](./docs/verifylog.postman_collection.json)

Import the collection into Postman and configure
the API base URL and authentication values according
to the documented environment.

### Health Endpoint

```http
GET /api/health
```

Local URL:

```text
http://localhost:5000/api/health
```

---

## Security & Engineering Practices

VerifyLog incorporates security-oriented engineering
practices across authentication, authorization,
validation, integrations, and report generation.

| Security Area | Implementation |
| :--- | :--- |
| Authentication | HS256 JWT with issuer and audience verification |
| Password Protection | bcryptjs password hashing with cost factor 12 |
| Password Validation | Validation against bcrypt's 72-byte input limit |
| Frontend Token Storage | In-memory JWT storage |
| Authorization | Server-enforced team and project permissions |
| Tenant Isolation | Team-scoped and project-scoped resource access |
| Input Validation | Zod-based schema validation |
| HTTP Security | Helmet middleware |
| Rate Limiting | express-rate-limit |
| Cross-Origin Requests | Configurable CORS origin |
| Independent Review | Server-side self-review prevention |
| GitHub Integration | Canonical URL and commit SHA validation |
| Gemini Integration | Minimized prompt context and structured response validation |
| Audit Metadata | Restricted metadata allow-lists and immutable fields |
| Report Generation | Output escaping, size limits, and safe filenames |

These mechanisms reduce specific application risks
but do not constitute a comprehensive security
certification.

For detailed security considerations, refer to:

[Security Review](./docs/security-review.md)

---

## Testing & Quality Assurance

VerifyLog includes automated backend tests, frontend
utility tests, static code analysis, and production
build validation.

<p align="center">
  <img
    src="https://img.shields.io/badge/Recorded_Backend_Tests-243%2F243-22C55E?style=for-the-badge"
    alt="Recorded Backend Test Results"
  />
  <img
    src="https://img.shields.io/badge/Recorded_Frontend_Tests-9%2F9-22C55E?style=for-the-badge"
    alt="Recorded Frontend Test Results"
  />
  <img
    src="https://img.shields.io/badge/Recorded_Lint_Errors-0-14B8A6?style=for-the-badge"
    alt="Recorded Lint Results"
  />
</p>

### Run Backend Tests

From the repository root:

```bash
cd server

npm ci

npm test
```

### Run Frontend Tests

From the repository root:

```bash
cd client

npm ci

node --test tests/utils.test.mjs
```

### Run Frontend Lint

From the repository root:

```bash
cd client

npm run lint
```

### Generate Production Build

From the repository root:

```bash
cd client

npm run build
```

### Dependency Security Audit

Run the following command separately inside both
`server/` and `client/`:

```bash
npm audit
```

Review the reported findings before applying
dependency updates.

Avoid blindly applying breaking dependency upgrades.

### Recorded Automated Test Results

The following results are retained from the project's
documented Phase 9/10 validation.

| Validation Check | Recorded Result |
| :--- | :--- |
| Backend test files | 22 / 22 passed |
| Backend automated tests | 243 / 243 passed |
| Frontend utility tests | 9 / 9 passed |
| Frontend ESLint errors | 0 |
| Frontend ESLint warnings | 0 |
| Frontend production build | Passed |
| Production build warnings | 0 |
| Live MongoDB integration validation | Pending documented execution |
| Browser end-to-end validation | Pending documented execution |
| Online dependency vulnerability audit | Pending documented execution |

### Production Build Metrics

| Metric | Recorded Result |
| :--- | :--- |
| Main index bundle | 412.57 kB |
| Gzip-compressed index bundle | 133.84 kB |
| Route-level code splitting | Enabled |

The recorded results represent the documented
validation run and are not automatically updated
CI results.

Passing automated tests does not independently
establish complete browser, database, deployment,
or production security correctness.

Detailed validation documentation:

- [Test Plan](./docs/test-plan.md)
- [Quality Assurance Report](./docs/phase9-quality-report.md)

---

## Deployment

VerifyLog includes a Render deployment configuration
for the backend.

```text
render.yaml
```

The application can be deployed using separate frontend
and backend hosting environments, with MongoDB
configured as the persistence layer.

### Deployment Configuration

| Component | Configuration |
| :--- | :--- |
| Frontend | Vite production build |
| Backend | Node.js / Express service |
| Database | MongoDB Atlas or appropriately hosted MongoDB |
| Backend deployment configuration | `render.yaml` |
| Environment variables | Configured through the hosting provider |

Before publishing a deployment:

- Configure production environment variables.
- Configure the correct frontend CORS origin.
- Verify database connectivity.
- Validate the health endpoint.
- Test authentication and authorization.
- Verify the complete activity and independent review lifecycle.
- Ensure development-only demo seeding is disabled.

### Deployment Status

| Deliverable | Status |
| :--- | :--- |
| GitHub Repository | [Available](https://github.com/devang06D/Frigga_VerifyLog) |
| Backend deployment configuration | Available |
| Application screenshots | Included in this README |
| Live frontend URL | Pending publication |
| Live backend URL | Pending publication |
| Demonstration video | Pending publication |

For complete deployment instructions, refer to:

[Deployment Guide](./docs/deployment.md)

---

## AI-Assisted Development & Code0 Disclosure

VerifyLog was developed with AI-assisted engineering
workflows.

The project itself emphasizes transparent AI usage,
structured verification, human accountability,
and evidence-based engineering decisions.

The same principles apply to the development of
VerifyLog.

### AI Usage Transparency

The consolidated development disclosure documents
AI assistance and the associated engineering process.

[AI Usage Disclosure](./docs/ai-usage.md)

### Code0 Assessment Requirement

**Status: BLOCKED / UNMET**

Code0 could not be successfully initialized on the
Windows 11 development environment due to documented
extension and runtime issues.

Antigravity assistance is disclosed separately and
is not represented as Code0 usage.

Troubleshooting details and the recorded development
environment issues are available in:

[Code0 Troubleshooting Documentation](./docs/code0-issues.md)

This disclosure is retained to ensure transparency
regarding assessment requirements and the actual
tools used during development.

---

## Known Limitations

VerifyLog is an assessment-stage engineering
implementation with explicitly documented limitations.

| Limitation | Current Behavior |
| :--- | :--- |
| Session Persistence | In-memory JWT sessions end when the browser is refreshed |
| Token Revocation | Logout does not invalidate previously issued JWTs on the server |
| Audit Consistency | Audit writes are best-effort and are not wrapped in multi-document MongoDB transactions |
| Historical Coverage | Point-in-time verification coverage snapshots are not persisted |
| GitHub Integration | Currently supports public repositories only |
| Gemini Integration | Requires an explicitly configured Gemini API key |
| Browser E2E Testing | Complete browser end-to-end validation remains pending in the recorded test documentation |
| Dependency Audit | Online dependency vulnerability audit remains pending in the recorded test documentation |

These limitations are intentionally documented rather
than hidden behind unsupported production-readiness
claims.

[View Complete Known Limitations](./docs/known-limitations.md)

---

## Future Improvements

The following enhancements represent potential
future engineering work and are not claimed as
currently implemented.

- [ ] Server-side refresh token and session revocation flow.
- [ ] Transactional audit logging using MongoDB replica sets.
- [ ] Point-in-time verification coverage history snapshots.
- [ ] Private GitHub repository integration through OAuth.
- [ ] GitHub commit webhook synchronization.
- [ ] Automated Playwright browser end-to-end testing.
- [ ] Continuous integration workflows for automated quality checks.
- [ ] Expanded production integration and security validation.

---

## Documentation

VerifyLog includes detailed technical documentation
covering architecture, API behavior, security,
testing, deployment, analytics, and AI-assisted
development.

### Architecture & Engineering

| Document | Description |
| :--- | :--- |
| [System Architecture](./docs/architecture.md) | System architecture, verification workflows, and entity relationships |
| [API Reference](./docs/api-reference.md) | REST API endpoints, permissions, payloads, and responses |
| [Analytics Metric Definitions](./docs/analytics-metric-definitions.md) | Metric definitions and interpretation |
| [Postman Collection](./docs/verifylog.postman_collection.json) | Importable API request templates |

### Testing & Security

| Document | Description |
| :--- | :--- |
| [Test Plan](./docs/test-plan.md) | Automated and manual validation requirements |
| [Quality Assurance Report](./docs/phase9-quality-report.md) | Recorded testing and build validation results |
| [Security Review](./docs/security-review.md) | Security controls and engineering considerations |
| [Known Limitations](./docs/known-limitations.md) | Documented implementation constraints |

### Deployment & Assessment

| Document | Description |
| :--- | :--- |
| [Deployment Guide](./docs/deployment.md) | Application deployment instructions |
| [Demo Script](./docs/demo-script.md) | Structured application demonstration workflow |
| [Submission Checklist](./docs/submission-checklist.md) | Assessment deliverables and completion status |
| [Interview Preparation](./docs/interview-preparation.md) | Project-related technical preparation notes |

### AI-Assisted Development

| Document | Description |
| :--- | :--- |
| [AI Usage Disclosure](./docs/ai-usage.md) | Transparent disclosure of AI-assisted development |
| [Code0 Troubleshooting](./docs/code0-issues.md) | Documented Code0 initialization issues and limitations |

---

## Engineering Philosophy

VerifyLog is built around the principle that AI should
accelerate engineering without replacing engineering
accountability.

The project emphasizes:

- Understanding the problem before implementing a solution.
- Deterministic decisions where reliability is required.
- Human oversight for consequential engineering changes.
- Evidence-based verification instead of unsupported assumptions.
- Transparent documentation of AI usage.
- Explicit acknowledgment of technical limitations.
- Continuous improvement through testing and engineering feedback.

---

## Author

### Devang Dhawne

**Artificial Intelligence & Data Science**

Interested in Artificial Intelligence, Machine Learning,
Generative AI, Backend Engineering, and Full-Stack
Software Development.

Focused on building practical, intelligent, and reliable
software systems while continuously exploring modern
engineering practices and emerging technologies.

<p>
  <a href="https://github.com/devang06D">
    <img
      src="https://img.shields.io/badge/GitHub-devang06D-181717?style=for-the-badge&logo=github&logoColor=white"
      alt="GitHub Profile"
    />
  </a>
</p>

---

## Acknowledgment

VerifyLog was developed as part of the Software
Developer Intern assessment at **Frigga Cloud Labs**.

The project explores how structured software engineering
practices, deterministic governance policies, and
independent human verification can support responsible
AI-assisted development.

---

<p align="center">
  <strong>🛡️ VerifyLog</strong>
</p>

<p align="center">
  AI accelerates development. Verification preserves accountability.
</p>

<p align="center">
  <sub>
    Built with the MERN Stack · Designed for Responsible
    AI-Assisted Engineering
  </sub>
</p>
