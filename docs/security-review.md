# VerifyLog Security Review (Phase 9)

## Scope
Defensive local source code inspection, static pattern scan, configuration review, and Supertest regression tests. No external systems were scanned or probed.

## Findings & Status

| Area | Status | Notes / Evidence |
| --- | --- | --- |
| Secret files in Git | **Fixed** | Added `mongodb credentials.txt` & `*credentials*.txt` to `.gitignore`; confirmed `server/.env`, `client/.env`, and `mongodb credentials.txt` are ignored via `git check-ignore -v`. |
| Env template accuracy | **Fixed** | Corrected `MONGO_URI` → `MONGODB_URI` in `server/.env.example` and `README.md`; added `CUSTOM_DNS_SERVERS`. |
| Hardcoded DNS override | **Fixed** | `server/src/config/db.js` now applies custom DNS only when `CUSTOM_DNS_SERVERS` is set. |
| JWT verification secret guard | **Fixed** | Both `generateToken` and `verifyToken` enforce `JWT_SECRET.length >= 32`, `HS256`, `issuer: "verifylog"`, `audience: "verifylog-api"`. |
| Global API rate limiting | **Fixed** | Added `300 req / 15 min` limiter on `/api` (excluding `/api/health`) alongside stricter limits on `/api/auth` (20 / 15 min) and `POST .../recommendations` (15 / 15 min). |
| Broken access control / IDOR | **Verified (Mocked)** | `phase9.security.test.js` verified Team Alpha cannot access any of Team Beta's 14 scoped endpoints (`404`). |
| Mass assignment | **Verified** | Strict Zod schemas reject client-controlled `coverage`, `status`, `outcome`, `riskAssessment` (`400`). |
| NoSQL operator injection | **Verified** | Analytics `$match` stage is strictly allow-listed; unknown query params rejected by `.strict()`. |
| XSS / unsafe HTML / Markdown | **Verified** | Static scan found zero `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `eval()`, or `new Function` in `client/src` and `server/src`. Report previews render inside `<pre>` as plain text; Markdown exports escape HTML brackets, pipes, and backtick fences. |
| SSRF (GitHub integration) | **Verified** | Only canonical `https://github.com/owner/repo` accepted; Octokit called from validated `{ owner, repo }` rather than fetching user URLs. |
| External AI data minimization | **Verified** | Gemini requests are manual opt-in, redact Bearer/JWT/API keys/DB URIs/passwords/emails, wrap data in `<untrusted_activity_data>`, and validate output with Zod. |
| Frontend token storage | **Verified** | JWT stays in JavaScript memory only. `localStorage` stores only non-sensitive `selectedTeamId` and `selectedProjectId`. |
| HTTP headers & payload limits | **Verified** | Helmet active (`x-content-type-options: nosniff`, `x-powered-by` absent); JSON body capped at `100kb` (`413`). |
| Dependency audit (`npm audit`) | **Blocked Offline** | `registry.npmjs.org` unreachable in sandbox (`ENOTFOUND`). Run `npm audit` locally before deployment. |

## Remaining Security Limitations
1. **No server-side JWT revocation:** Logout clears the token from client memory; previously issued tokens remain valid until expiration (`JWT_EXPIRES_IN`, default `1h`).
2. **Session persistence:** Refreshing the browser tab ends the frontend session because tokens are kept strictly in memory.
3. **Best-effort audit logging:** `recordAudit` catches DB errors and returns `false` rather than rolling back the primary mutation in a MongoDB multi-document transaction. Audit writes are therefore **not** transactionally guaranteed.
4. **Offline dependency audit:** `npm audit` for `server/` and `client/` must be executed online by the operator.
5. **Single-process rate limiter:** `express-rate-limit` uses the default in-memory store (acceptable for single-instance deployment; distributed deployments require a shared store).
