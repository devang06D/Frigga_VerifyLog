# VerifyLog Deployment Guide

> **Note:** No cloud resources have been created or deployed automatically. Follow these steps only after explicit authorization and account/eligibility verification.

## 1. Prerequisites
- Node.js 20+ (tested on Node.js 24)
- MongoDB Atlas cluster (recommended: separate databases for development and production)
- GitHub repository containing this clean codebase (without `.env` or `*credentials*.txt`)
- Hosting accounts (e.g., Render for `server/` and Vercel for `client/` — verify current plan availability and pricing)

## 2. MongoDB Atlas Production Configuration
1. Create a dedicated production database (e.g., `verifylog_prod`) separate from development.
2. Create a least-privilege database user with `readWrite` scoped only to the VerifyLog database (avoid `atlasAdmin`).
3. Configure Network Access carefully: allow only the backend host's egress IPs where supported. Avoid `0.0.0.0/0` unless required by dynamic hosting egress, and document the trade-off.
4. Enable Atlas automated backups/snapshots according to your cluster tier.
5. Connection timeout is configured at `15000ms` (`serverSelectionTimeoutMS`).

## 3. Backend Deployment (Render Blueprint)
A secret-free blueprint is provided at [`render.yaml`](../render.yaml):
- **Root Directory:** `server`
- **Build Command:** `npm ci`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`

Set the following environment variables in the Render dashboard (`sync: false` keys must be supplied manually):
| Variable | Required | Example / Notes |
| --- | --- | --- |
| `NODE_ENV` | Yes | `production` |
| `PORT` | Yes | Provided by host (default `5000`) |
| `MONGODB_URI` | Yes | Atlas connection URI pointing to production DB |
| `JWT_SECRET` | Yes | Random 32+ character secret (`openssl rand -hex 32`) |
| `JWT_EXPIRES_IN` | Optional | `1h` (default) |
| `CLIENT_URL` | Yes | Exact deployed frontend origin (e.g. `https://verifylog.vercel.app`, no trailing slash) |
| `CUSTOM_DNS_SERVERS` | Optional | Leave blank on cloud hosts (use OS DNS) |
| `GITHUB_TOKEN` | Optional | Fine-grained read-only token for higher public repo rate limits |
| `GEMINI_API_KEY` | Optional | Enables AI verification recommendations |
| `GEMINI_MODEL` | Optional | `gemini-2.5-flash` (default) |

### Reverse Proxy / Rate Limiting Note
If deploying behind a proxy/load balancer, confirm `req.ip` handling before enabling `app.set("trust proxy", 1)` in `server/src/app.js` so `express-rate-limit` tracks client IPs accurately.

## 4. Frontend Deployment (Vercel)
[`client/vercel.json`](../client/vercel.json) configures SPA rewrites for React Router routes and basic security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`).

- **Root Directory:** `client`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variable:** `VITE_API_URL=https://<your-backend-host>/api`

Never place backend secrets (`MONGODB_URI`, `JWT_SECRET`, `GITHUB_TOKEN`, `GEMINI_API_KEY`) in any `VITE_*` variable.

## 5. CORS Verification
After deploying the frontend, confirm `CLIENT_URL` on the backend matches the exact HTTPS frontend origin (`https://<app>.vercel.app`). Do not set wildcard `*` origins.

## 6. Post-Deployment Smoke Test Plan (Execute After Authorized Deploy)
- [ ] `GET https://<backend>/api/health` returns `200` with `success: true`.
- [ ] Frontend loads at `https://<frontend>` with zero console errors.
- [ ] Direct refresh on `/dashboard`, `/projects`, `/analytics`, `/reports` serves the SPA (no 404).
- [ ] Register & log in with synthetic accounts.
- [ ] Create team, add member, assign reviewer role, create project.
- [ ] Log AI-assisted activity → confirm server risk classification & dynamic checklist.
- [ ] Confirm incomplete submission is rejected (`409`).
- [ ] Complete checks with synthetic evidence → submit → confirm creator self-review blocked (`403`).
- [ ] Sign in as reviewer → complete review → verify audit timeline & dashboard/analytics.
- [ ] Download individual, project, and AI usage `.md` reports.
- [ ] Verify unauthorized cross-team or unauthenticated requests return `401`/`403`/`404`.
- [ ] Verify GitHub metadata and Gemini recommendations (or confirm graceful unavailable message if unconfigured).

## 7. Rollback Guidance
- Keep previous Render/Vercel deployments available for instant rollback from the provider dashboard.
- Schema changes in Phases 7–8 (`Activity.githubCommit` defaulting to `null`, separate `recommendations` collection) are backward-compatible and do not require destructive migrations.
