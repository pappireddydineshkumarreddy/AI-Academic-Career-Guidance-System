# CareerAI — Phase 18 Deployment & Infrastructure Readiness Audit

**Date:** 2026-11-30  
**Scope:** Hosting architecture, HTTPS/TLS, environment config, database & file persistence, container hardening, logging/monitoring, error reporting, and availability/recovery planning.

---

## 1. Infrastructure & Architecture Inventory

- **Frontend (`client/`):** React 18 + Vite 7 static SPA built cleanly (`dist/index.html` + chunked JS/CSS assets, `7.0–7.8s` build time, `VITE_API_BASE_URL` / `VITE_API_URL` build-time API origin config). Notice `client/vercel.json` or Nginx SPA fallback config should ensure deep links (`/overview`, `/colleges`, `/admin`) rewrite to `/index.html`.
- **Backend (`backend/`):** FastAPI `0.115.6` + Uvicorn (`0.34.0`) + Alembic `1.14.1` (`alembic.ini` + `Dockerfile` + `Procfile` present). Built-in Scikit-learn `rf-v2.1` `.joblib` artifact loads on boot (`~1-2s`).
- **Storage:** Zero user-uploaded files on disk (`Resume` exports via browser Print/PDF, catalog assets statically bundled). Persistent state resides entirely in the relational database (`SQLite` locally or `PostgreSQL` via `psycopg[binary]`).

---

## 2. Production Infrastructure Readiness Assessment (`P0–P3`)

| ID | Severity | Area | Finding & Current State | Production Requirement Before Go-Live |
|---|---|---|---|---|
| **OPS-01** | **P1 (High)** | **Container & Deployment Config (`backend/Dockerfile`)** | **Container Runs as `root` & Missing `HEALTHCHECK`:** `Dockerfile` uses `python:3.12-slim` without creating/switching to a non-root `USER`, has no `HEALTHCHECK` probing `/api/health`, and launches `uvicorn` directly in a single process (note: fine for single-worker SQLite, suboptimal for scaled PostgreSQL without `--workers` + Redis rate limiting). | Add a non-root `appuser` + `USER appuser` in `Dockerfile`, add Docker `HEALTHCHECK` targeting `/api/health`, and pair multi-worker deployments with PostgreSQL + external Redis rate limiting. |
| **OPS-02** | **P1 (High)** | **Database Hosting (`database.py`, `migrate_sqlite_to_postgres.py`)** | **SQLite Default & Incomplete Postgres Migration Tool:** SQLite works only on single-node deployments with an encrypted persistent volume; `migrate_sqlite_to_postgres.py` misses 12 Phase 12–15 tables (`DB-01`). | Fix `migrate_sqlite_to_postgres.py`, provision managed PostgreSQL with automated point-in-time recovery (PITR) & daily snapshots, and run `alembic upgrade head` in a release hook. |
| **OPS-03** | **P2 (Medium)** | **HTTPS / TLS & Proxy Headers (`main.py`)** | Application listens on HTTP `0.0.0.0:${PORT:-8001}` expecting TLS termination at platform load balancer / reverse proxy (Render/Cloudflare/Nginx), **without** HSTS headers or Uvicorn `--proxy-headers` handling. | Terminate HTTPS via Let's Encrypt / managed TLS, redirect HTTP -> HTTPS at edge, add HSTS, and configure trusted proxy headers cleanly. |
| **OPS-04** | **P2 (Medium)** | **Monitoring, Structured Logging & Error Reporting (`main.py:65-71`)** | Uses bare `logging.getLogger("careerai")` without JSON structured logging configuration, request correlation IDs, latency metrics, or external alerting (Sentry/OpenTelemetry). `AuditLog` writes operational/auth events to DB, which helps forensics, but 500 stack traces only write to container stdout/stderr. | Configure structured JSON request/error logging, external error alerting (`Sentry` or cloud log alerts on 5xx spikes & failed admin logins), and uptime probes on `/api/health`. |
| **OPS-05** | **P2 (Medium)** | **Frontend SPA Routing & Static Hosting Config (`client/`)** | No standalone `nginx.conf`, `_redirects`, or `vercel.json` is currently checked into `client/` to handle direct refreshes on `/colleges` or `/admin` in static CDN hosting. | Add platform-appropriate SPA fallback rewrite (`/* -> /index.html 200`) and cache headers (`Cache-Control: immutable` on `/assets/*`, `no-cache` on `index.html`). |
| **OPS-06** | **P3 (Low)** | **Environment Variable Checklist (`.env.example`)** | `backend/.env.example` cleanly documents `ENVIRONMENT=production`, `ALLOW_DEMO_MODE=false`, `JWT_SECRET` (`>=32` chars), `CORS_ORIGINS`, `GEMINI_API_KEY`, and `ADMIN_BOOTSTRAP_PASSWORD` (`>=12` chars). Missing `RATE_LIMIT` / `TRUSTED_HOSTS` vars for future scaling. | Provision secrets strictly in cloud secret manager; rotate bootstrap admin password after initial login. |

---

## 3. Production Go-Live Minimum Checklist
1. `ENVIRONMENT=production`, `ALLOW_DEMO_MODE=false`, `JWT_SECRET` >= 48 random chars, explicit `CORS_ORIGINS=https://<frontend-domain>`.
2. `ADMIN_BOOTSTRAP_PASSWORD` >= 16 random chars (or create admin via verified DB seed before launch).
3. Managed PostgreSQL (`DATABASE_URL=postgresql+psycopg://...`) + complete 23-table migration verified + automated daily backups + restore drill.
4. `GEMINI_API_KEY` provisioned with spend cap + verified 1 live smoke test response (confirming `gemini-2.5-flash` availability).
5. Reverse proxy TLS (`HTTPS` + HSTS + CSP) + SPA `/index.html` fallback rewrite + 5xx alerting & `/api/health` uptime monitor.
