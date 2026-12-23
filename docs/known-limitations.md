# VerifyLog Known Limitations

## Authentication & Sessions
- In-memory JWT storage clears the session on browser refresh (chosen intentionally to avoid `localStorage` XSS token exposure).
- Logout does not revoke already-issued JWTs server-side; tokens remain valid until expiry (`JWT_EXPIRES_IN`).

## Audit Consistency
- `AuditLog` writes are **best-effort**: if `AuditLog.create` fails after a primary mutation saves, the API still succeeds and logs an error server-side. Multi-document MongoDB transactions are not currently enabled.
- Audit records are schema-immutable with no update/delete endpoints, but should not be described as cryptographically tamper-proof or externally anchored.

## Analytics & Reporting
- Historical coverage snapshots are not persisted; coverage trends grouped by creation date reflect **current** stored coverage, not point-in-time history.
- Project list endpoints (`GET .../activities`) return at most 100 active records per project (the dashboard displays an explicit cap warning when reached; the dedicated `/analytics` page uses MongoDB `$facet` aggregation across all matched records).
- Detailed activity tables in project Markdown reports are capped at 100 matching rows, and total report output is capped at 512 KB.
- Comparative tool/category metrics reflect small observed sample sizes and must not be interpreted as causal claims.

## External Integrations
- **GitHub:** Supports public `https://github.com/owner/repo` repositories only (no OAuth, private repos, webhooks, or org-wide sync). Changed-file snapshots are capped at 100 files and omit source patches.
- **Gemini:** Advisory only; requires server-side `GEMINI_API_KEY`. When unset or unavailable, `POST .../recommendations` degrades gracefully with HTTP `503`.
- Live GitHub, Gemini, and MongoDB Atlas end-to-end checks were not executed in the offline sandbox.

## Assessment Tooling
- Code0 remains blocked by local Windows/runtime issues documented in [`docs/code0-issues.md`](./code0-issues.md). Antigravity assistance is documented separately and never attributed to Code0.

## Deployment & Operations
- Dependency vulnerability auditing (`npm audit`) requires outbound registry access and must be run locally before deployment.
- Production deployment, reverse-proxy `trust proxy` configuration, HTTPS termination, and external monitoring are out of scope for Phases 1–9.
