# VerifyLog Test Plan & Coverage Matrix

## Layered Testing Strategy

| Layer | Runner | Location | Actual Count |
| --- | --- | --- | --- |
| Model validation | Vitest | `server/tests/*.model.test.js` | 3 files (38 tests) |
| Utility / middleware / RBAC | Vitest | `jwt`, `auth.validator`, `auth.middleware`, `permissions` | 4 files (36 tests) |
| Core verification services | Vitest | `risk`, `verificationPolicy`, `coverage`, `verificationWorkflow`, `activity`, `audit` | 6 files (84 tests) |
| Phase 7–8 services | Vitest | `github.service`, `gemini.service`, `analytics.service`, `report.service` | 4 files (29 tests) |
| API integration & security | Vitest + Supertest | `team.integration`, `activity.integration`, `phase7.integration`, `phase8.integration`, `phase9.security` | 5 files (56 tests) |
| Frontend utility unit tests | `node:test` | `client/tests/utils.test.mjs` | 1 file (9 tests) |
| Live Browser E2E | Manual / Local | Full stack (`5173` + `5000` + Atlas) | Pending local run |

## Coverage by Domain
- **Authentication & JWT:** Registration/login validation, 72-byte password cap, hashing, HS256 issuer/audience/expiry checks, missing/invalid tokens, DB failure handling, auth rate limiting.
- **RBAC & Multi-Tenant Isolation:** Owner, Developer, Reviewer, non-member, unauthenticated user, Team Alpha vs. Team Beta matrix across 14 endpoints, mismatched IDs.
- **Risk Classification & Policy:** Every category, file-path escalation, indicator escalation, unknown category fallback, deterministic policy generation, weights, mandatory vs. optional checks, policy version.
- **Coverage & Approval Gate:** Empty/partial/complete checklists, missing evidence, invalid weights/timestamps/identities, duplicates, exact threshold comparisons, non-circular submission readiness, self-review block, `modified_accepted` manual-changes rule.
- **Lifecycle & Audit:** Draft → In Verification → Pending Review → Completed transitions, verification reset on edits/file sync, immutability post-completion, archive restrictions, best-effort audit persistence verification.
- **External Integrations (Mocked):** GitHub URL/SHA validation, SSRF rejection, normalization, rate-limit/timeout/404/auth errors; Gemini sanitization, untrusted-data framing, Zod validation, missing API key `503`, caching, staleness.
- **Analytics & Reports:** UTC filter validation, zero denominators (`null`), `$match` allow-listing, gap filling, insights sample sizes, Markdown/HTML escaping, dynamic code fences, path-traversal-proof filenames, 512 KB cap, actual AI tool preservation.

## Manual Local E2E Checklist (20 Scenarios)
Run locally with MongoDB Atlas connected and two synthetic test accounts (`owner@test.local` and `reviewer@test.local`):
1. Register/sign in as owner.
2. Create test team.
3. Add developer member.
4. Assign reviewer role.
5. Create project (optionally with public GitHub URL).
6. Create AI-assisted activity.
7. Confirm server-assigned risk level & escalation reasons.
8. Confirm dynamic checklist matches risk level.
9. Attempt incomplete submission → confirm HTTP `409` + blockers.
10. Complete permitted checks with clearly labeled synthetic evidence.
11. Confirm weighted coverage updates from backend.
12. Submit for independent review → confirm `pending_review`.
13. Confirm creator self-review is blocked (`403`).
14. Sign in as separate reviewer account.
15. Approve (`accepted` / `modified_accepted`) or reject activity.
16. Confirm final status, outcome, reviewer identity, and timestamp.
17. Inspect Audit Timeline entries.
18. Inspect Dashboard & Analytics KPIs/charts/insights.
19. Generate & download Individual, Project, and AI Usage Markdown reports.
20. Verify mobile viewport drawer, responsive tables, and modals.
