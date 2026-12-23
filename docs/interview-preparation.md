# VerifyLog — Technical Interview Preparation Guide

Concise answers grounded directly in the actual VerifyLog source code.

### 1. Why did you build VerifyLog, and why MERN?
AI coding tools accelerate code generation, creating a governance gap where changes can land without consistent testing, evidence, or independent review. MERN (`MongoDB`, `Express 5`, `React 19`, `Node.js`) provides rapid end-to-end JavaScript development, flexible nested snapshots for verification checklists/policies in MongoDB, and strong schema validation with Mongoose + Zod.

### 2. How does authentication work, and why are JWTs stored in memory?
`server/src/utils/jwt.js` signs HS256 tokens with `issuer: "verifylog"`, `audience: "verifylog-api"`, `subject: userId`, and a validated `>= 32`-character `JWT_SECRET`. `AuthContext` holds the token strictly in JavaScript memory (`api/axios.jsx`) — never in `localStorage` or `sessionStorage` — to reduce XSS token theft risk. Trade-off: refreshing the browser tab ends the session, and logout clears client memory without server-side JWT revocation.

### 3. How are multi-tenant isolation and RBAC enforced?
Every scoped request flows through `authenticate` → `requireTeamMembership` (queries `Team.findOne({ _id: teamId, "members.user": req.user._id })`) → `requirePermission(...)` → `requireProjectAccess` (queries `Project.findOne({ _id: projectId, team: req.team._id })`). Roles are `owner`, `developer`, and `reviewer`. Non-members receive `404` so resource existence is not leaked. Frontend permission checks are for UX only; the backend enforces all rules.

### 4. Why is risk classification deterministic instead of LLM-based?
Governance decisions must be reproducible, auditable, and resistant to prompt injection or model drift. `risk.service.js` maps each activity category to a base risk, escalates via file-path regex rules (`auth`, `db`, `Dockerfile`, `package.json`, etc.) and declared impact indicators, takes the highest risk rank (`1–4`), and records explainable reasons plus `policyVersion: "1.0.0"`.

### 5. How do dynamic verification policies and weighted coverage work?
`verificationPolicy.service.js` snapshots mandatory/optional checks, weights, evidence requirements, and `minimumCoverage` (`low: 60%`, `medium: 75%`, `high: 85%`, `critical: 100%`) onto the activity. `coverage.service.js` counts a check as satisfied only if `completed === true`, `completedBy` and valid `completedAt` exist, and mandatory evidence is non-empty. Exact unrounded integer math (`completedWeight * 100 < minimumCoverage * totalWeight`) enforces the approval threshold.

### 6. Why does verification coverage NOT equal AI correctness?
Coverage only measures whether required verification steps were marked complete with supplied evidence. A developer could record weak evidence or miss a subtle bug. Coverage is governance completion — never a probability that code is safe or correct.

### 7. How did you avoid the circular submission dependency?
An activity requires `independent_review` to be approved, yet independent review happens *after* submission. `evaluateSubmissionReadiness()` in `verificationWorkflow.service.js` clones the verification snapshot in memory, simulates `independent_review` as completed (never persisted), and checks whether the approval gate would pass. Thus creators must complete all non-review mandatory checks before submitting, while reviewers complete the real `independent_review` check.

### 8. How is self-review prevented?
Both `reviewPolicy.js` (`reviewerId.toString() === creatorId.toString()`) and a Mongoose pre-validate hook on `Activity.js` reject self-review. `updateCheck` also returns `403` if a creator tries to complete `independent_review` directly.

### 9. What happens when an activity is edited after verification begins?
`updateActivity` calls `resetActivityVerification(activity)`, which re-runs risk classification and policy generation, clears completed checks and evidence, sets `coverage = 0`, and resets `status = "draft"`. The same reset runs when `POST .../github/commit` with `syncFiles: true` adds new paths to `filesTouched`.

### 10. How does audit logging work, and what are its limitations?
`audit.service.js` appends immutable `AuditLog` documents with strict per-action metadata allow-lists. Currently it is **best-effort**: if `AuditLog.create` fails, it logs the error and returns `false` rather than rolling back via a MongoDB multi-document transaction. Therefore we accurately describe it as append-only best-effort auditing, not transactionally guaranteed or cryptographically tamper-proof.

### 11. How are GitHub and Gemini secured, and how do they degrade?
- **GitHub (`github.service.js`):** Strict URL validation (`https://github.com/owner/repo` only, no credentials/queries/extra paths) prevents SSRF. Octokit uses validated `{ owner, repo }`, strips author emails and patches, and enforces a 10s timeout.
- **Gemini (`gemini.service.js`):** Opt-in only, strictly advisory (never touches coverage/status/checks), scrubs secrets/JWTs/emails/DB URIs, wraps input in `<untrusted_activity_data>`, enforces structured JSON via Zod, and caches by SHA-256 `contextFingerprint` so edits mark recommendations stale. Missing `GEMINI_API_KEY` returns `503` while core workflows stay fully functional.

### 12. How are analytics and Markdown reports built safely?
Analytics uses MongoDB `$facet` aggregation pipelines with strictly allow-listed `$match` stages (preventing NoSQL operator injection), UTC day/week gap filling, and safe zero-denominator `null` values. Markdown reports are generated in memory (≤512 KB), escape HTML angle brackets/pipes/dynamic code fences, strip path-traversal characters from filenames, and render in the UI inside `<pre>` as plain text.

### 13. How was the app tested and what AI assistance was used?
22 backend Vitest test files (243/243 passing), 9 frontend `node:test` utility tests, 0 ESLint errors, and a code-split Vite production build (`index` 412.57 kB, 0 warnings). Live external tests (MongoDB Atlas, GitHub, Gemini, browser E2E, `npm audit`) remain pending local online execution. AI assistance disclosure is tracked transparently in `docs/ai-usage.md` (distinguishing Antigravity from blocked Code0).
