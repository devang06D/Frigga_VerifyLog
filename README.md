# VerifyLog

**AI-assisted development. Human-verified decisions.**

A risk-based AI-assisted software development verification and governance platform built with the MERN stack for the Software Developer Intern assessment at **Frigga Cloud Labs**.

> **Links:** Repository, live deployment, and demo video URLs will be added after authorized publishing and deployment. See [`docs/submission-checklist.md`](./docs/submission-checklist.md).

---

## 1. Project Overview

VerifyLog helps engineering teams track AI-assisted software development contributions with structured governance. Instead of treating AI-generated code like ordinary unverified edits, VerifyLog records every contribution, classifies risk deterministically, generates dynamic verification policies, tracks weighted verification evidence, blocks self-review, enforces independent human approval gates, and exports traceable audit histories and Markdown reports.

## 2. Problem Statement

AI coding assistants accelerate software development, yet their contributions are often accepted without systematic testing, documented manual corrections, independent human review, or traceable evidence. Engineering teams need a lightweight, auditable workflow that records how AI was used and verifies changes before accepting them.

## 3. Proposed Solution

VerifyLog models AI-assisted changes as scoped, lifecycle-controlled activities inside teams and projects:
1. Record the prompt summary, AI contribution, manual edits, category, files touched, and risk indicators.
2. Automatically compute risk and generate a mandatory/optional verification checklist on the server.
3. Collect weighted verification evidence and submit when non-review requirements are satisfied.
4. Enforce independent human review (blocking self-review) before marking an activity accepted, modified & accepted, or rejected.
5. Analyze bottlenecks and export portable Markdown verification and AI usage disclosure reports.

## 4. Why VerifyLog Is Different

Unlike a generic task tracker, VerifyLog enforces actual software governance invariants:
- Deterministic, explainable risk classification (users cannot override risk or score).
- Dynamic verification policies with mandatory evidence and weighted thresholds.
- Non-circular submission readiness vs. final approval gate enforcement.
- Server-enforced self-review prevention (`reviewerId !== creatorId`).
- Immutable-field audit events with strict metadata allow-lists.
- Optional read-only public GitHub commit traceability (`@octokit/rest`).
- Optional opt-in advisory Gemini verification recommendations (`@google/genai`).
- Truthful AI Usage Disclosure Markdown reports that never relabel non-Code0 tools as Code0.

*Note: VerifyLog supports structured governance; it does not guarantee software correctness or security.*

## 5. Key Features

- **Authentication & RBAC:** HS256 JWT (issuer/audience verified), `bcryptjs` cost-12 password hashing, 72-byte validation, in-memory frontend token storage, and team roles (`owner`, `developer`, `reviewer`).
- **Multi-Tenant Team & Project Workspaces:** Strict team and project isolation across all APIs, member management (owner protected), GitHub repository URL configuration, and project archiving/restoration.
- **Risk Classification Engine:** Deterministic `low` / `medium` / `high` / `critical` scoring based on category base risk, file-path patterns, and impact indicators (`policyVersion: "1.0.0"`).
- **Dynamic Verification & Weighted Coverage:** Risk-tiered checklists with mandatory evidence and exact integer-math threshold checks (`low: 60%`, `medium: 75%`, `high: 85%`, `critical: 100%`).
- **Independent Review Queue:** Separate reviewer workflow supporting `accepted`, `modified_accepted` (requires documented manual changes), and `rejected` outcomes.
- **Optional GitHub Integration:** SSRF-safe canonical URL/SHA validation, repository metadata, paginated commit history, changed-file snapshots, and server-verified commit linking (auto-resets verification when `syncFiles` modifies `filesTouched`).
- **Optional Gemini Assistant:** Opt-in sanitized/minimized prompts, prompt-injection delimiting, Zod-validated structured JSON recommendations, caching, and SHA-256 context-fingerprint staleness tracking.
- **Advanced Analytics & Engineering Insights:** MongoDB `$facet` aggregation pipelines, UTC time-series trends (gap-filled, never fabricated), and deterministic non-causal insights with sample sizes.
- **Portable Markdown Reports:** In-memory Individual Activity, Project Verification, and AI Usage Disclosure `.md` exports with HTML/Markdown escaping, dynamic code fences, 512 KB cap, and path-traversal-safe filenames.

## 6. Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, Vite 8, Tailwind CSS v4, React Router v7, Axios, Recharts, Lucide React, React Hot Toast, `clsx`, `tailwind-merge` |
| Backend | Node.js, Express 5, MongoDB Atlas, Mongoose 9, `jsonwebtoken`, `bcryptjs`, Zod 4, Helmet, `express-rate-limit`, `cookie-parser`, CORS |
| Integrations | `@octokit/rest` v22.0.1 (optional), `@google/genai` v3.12.0 (optional) |
| Testing | Vitest 5, Supertest 7, Node built-in `node:test`, ESLint 10 |

## 7. Architecture & Database

Detailed Mermaid system, verification-flow, and Entity-Relationship diagrams are documented in [`docs/architecture.md`](./docs/architecture.md).

Core MongoDB collections:
- `users`, `teams`, `projects`, `activities`, `auditlogs`, `recommendations`.

## 8. API Overview

Complete endpoint reference, permissions, payloads, and responses are in [`docs/api-reference.md`](./docs/api-reference.md). Importable request templates live in [`docs/verifylog.postman_collection.json`](./docs/verifylog.postman_collection.json).

## 9. Local Installation & Running

### Prerequisites
- Node.js 20+ (verified with Node.js 24)
- MongoDB Atlas connection URI (or local MongoDB instance)

### Backend Setup (`server/`)
```powershell
cd D:\VerifyLog\server
npm ci
Copy-Item .env.example .env
# Edit .env: set MONGODB_URI, JWT_SECRET (32+ chars), CLIENT_URL=http://localhost:5173
# Optional: CUSTOM_DNS_SERVERS, GITHUB_TOKEN, GEMINI_API_KEY, GEMINI_MODEL
npm run dev
```
Health check: `http://localhost:5000/api/health`

### Frontend Setup (`client/`)
```powershell
cd D:\VerifyLog\client
npm ci
Copy-Item .env.example .env
# VITE_API_URL=http://localhost:5000/api
npm run dev
```
Open: `http://localhost:5173`

### Optional Non-Destructive Demo Seeding (Development Only)
```powershell
cd D:\VerifyLog\server
$env:ALLOW_DEMO_SEED="true"
$env:DEMO_USER_PASSWORD="YourStrongLocalPassword123!"
node scripts/seedDemo.js --confirm-dev-seed
```
Refuses to run when `NODE_ENV=production` and never deletes existing records.

## 10. Environment Variables

### Server (`server/.env.example`)
| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | Optional | API port (default `5000`) |
| `NODE_ENV` | Recommended | `development` or `production` |
| `MONGODB_URI` | **Yes** | MongoDB connection string |
| `JWT_SECRET` | **Yes** | Random secret, minimum 32 characters |
| `JWT_EXPIRES_IN` | Optional | JWT lifetime (default `1h`) |
| `CLIENT_URL` | **Yes** | Allowed CORS frontend origin |
| `CUSTOM_DNS_SERVERS` | Optional | Comma-separated DNS override (leave blank for OS DNS) |
| `GITHUB_TOKEN` | Optional | Server-side token for higher public GitHub API rate limits |
| `GEMINI_API_KEY` | Optional | Enables Gemini recommendations (`503` when unset) |
| `GEMINI_MODEL` | Optional | Defaults to `gemini-2.5-flash` |

### Client (`client/.env.example`)
| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_URL` | Optional | Backend API base URL (default `http://localhost:5000/api`) |

## 11. Testing Instructions & Actual Results

```powershell
# Backend test suite
cd D:\VerifyLog\server
npm test

# Frontend unit tests, lint, and production build
cd D:\VerifyLog\client
node --test tests/utils.test.mjs
npm run lint
npm run build
```

### Verified Automated Results (Phase 9/10)
| Check | Result |
| --- | --- |
| Backend Vitest suite | **PASS — 22/22 files, 243/243 tests** |
| Frontend unit tests (`node:test`) | **PASS — 9/9 tests** |
| Frontend ESLint | **PASS — 0 errors, 0 warnings** |
| Frontend Vite production build | **PASS — 0 warnings** (`index` 412.57 kB, gzip 133.84 kB, route code-splitting enabled) |
| Live MongoDB Atlas / Browser E2E | Pending local execution ([`docs/test-plan.md`](./docs/test-plan.md)) |
| Online `npm audit` | Pending local online execution |

## 12. Screenshots

Actual application screenshots are **not yet captured** in `screenshots/`. See the 11 recommended captures in [`docs/submission-checklist.md`](./docs/submission-checklist.md).

## 13. AI-Assisted Development & Code0 Disclosure

- **Consolidated disclosure:** [`docs/ai-usage.md`](./docs/ai-usage.md)
- **Code0 status:** **BLOCKED / UNMET** on Windows 11 due to extension/runtime issues documented in [`docs/code0-issues.md`](./docs/code0-issues.md). Antigravity assistance is transparently disclosed separately and never attributed to Code0.

## 14. Known Limitations

See [`docs/known-limitations.md`](./docs/known-limitations.md) for the complete list, including:
- In-memory JWT sessions end on browser refresh; logout does not revoke tokens server-side.
- `AuditLog` writes are best-effort (not wrapped in multi-document MongoDB transactions).
- Historical coverage snapshots are not persisted; creation-date trends show current coverage grouped by creation date.
- Public GitHub repositories only; Gemini requires `GEMINI_API_KEY`.

## 15. Future Improvements
- Server-side refresh token / session revocation flow.
- Transactional audit logging on MongoDB replica sets.
- Point-in-time coverage history snapshots.
- Private GitHub repository OAuth and commit webhook sync.
- Automated Playwright browser E2E suite in CI.

## 16. Documentation Index
- [`docs/architecture.md`](./docs/architecture.md) · [`docs/api-reference.md`](./docs/api-reference.md) · [`docs/analytics-metric-definitions.md`](./docs/analytics-metric-definitions.md)
- [`docs/deployment.md`](./docs/deployment.md) · [`docs/test-plan.md`](./docs/test-plan.md) · [`docs/security-review.md`](./docs/security-review.md)
- [`docs/phase9-quality-report.md`](./docs/phase9-quality-report.md) · [`docs/known-limitations.md`](./docs/known-limitations.md)
- [`docs/demo-script.md`](./docs/demo-script.md) · [`docs/interview-preparation.md`](./docs/interview-preparation.md) · [`docs/submission-checklist.md`](./docs/submission-checklist.md)
- [`docs/ai-usage.md`](./docs/ai-usage.md) · [`docs/code0-issues.md`](./docs/code0-issues.md)
