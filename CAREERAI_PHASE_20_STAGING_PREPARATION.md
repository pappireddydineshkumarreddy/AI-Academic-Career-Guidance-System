# CareerAI Phase 20 — Staging Preparation Overview

**Date:** 2026-11-30  
**Scope:** External staging preparation only (no public deployment, no primary DB changes, no ML retraining).

---

## 1. Inspected Deployment & Application Configuration

| Component | File(s) Inspected | Status | Notes |
|---|---|---|---|
| Backend Dockerfile | `backend/Dockerfile` | **VERIFIED** (config inspection) / **NOT VERIFIED** (image build) | Non-root user `careerai`, `HEALTHCHECK` on `/api/health`, runs `prestart.py` before `uvicorn`. |
| Docker Ignore | `backend/.dockerignore` | **PREPARED** | Created in Phase 20 to exclude `.venv`, `.env*` (except `.env.example`), `data/*.db*`, `backups/`, `.pytest_cache/`, and `tests/`. |
| Frontend Dockerfile | N/A | **NOT VERIFIED** (not present) | Frontend deploys as static Vite bundle (`client/dist/`) via Vercel, Netlify, or Nginx. |
| Docker Compose Stack | `docker-compose.yml` | **VERIFIED** (config inspection) / **BLOCKED** (runtime) | Postgres 16-alpine + backend service, `no-new-privileges:true`, `cap_drop: [ALL]`, persistent volumes. |
| Backend Dependencies | `backend/requirements.txt` | **VERIFIED** | Includes `psycopg[binary]==3.2.4`, `sqlalchemy==2.0.37`, `alembic==1.14.1`, `uvicorn[standard]==0.34.0`, `PyJWT==2.10.1`. |
| Frontend Package & Build | `client/package.json`, `client/vite.config.js` | **VERIFIED** | `tsc -b && vite build`, chunk splitting, dev-only `/api` proxy. |
| Alembic Migrations | `backend/alembic/versions/0013_phase18_security_hardening.py` | **VERIFIED** | Head at `0013_phase18_security_hardening` (adds `token_version`, `revoked_tokens`, `rate_limit_buckets`). |
| PostgreSQL Migration Script | `backend/scripts/migrate_sqlite_to_postgres.py` | **VERIFIED** (25-table order & SQLite parity) / **NOT VERIFIED** (live Postgres) | Covers all 25 ORM tables in FK-safe order with post-migration parity verification. |
| Database Verification Script | `backend/scripts/verify_postgres_staging.py` | **PREPARED** & **VERIFIED** (on disposable SQLite copy) | Read-only check for 25 tables, Alembic head, 513 colleges (`1–513`), admin user, and indexes. |
| Environment Templates | `.env.example`, `backend/.env.example`, `client/.env.example` | **PREPARED** / **VERIFIED** | Root `.env.example` synchronized with `backend/.env.example`; zero real secrets. |
| Prestart & Startup | `backend/scripts/prestart.py`, `backend/app/main.py` | **VERIFIED** | Serializes `alembic upgrade head` + `seed_database` + RF warmup via `cross_process_init_lock()`. |
| Health Endpoint | `GET /api/health` (`backend/app/main.py`) | **VERIFIED** | Exposes non-sensitive status (`status`, `environment`, `demo_enabled`, `model_version`, `gemini_configured` boolean); no secrets. |
| Backup & Restore | `backend/scripts/backup_db.py` | **VERIFIED** | Hot SQLite backup with SHA-256 sidecar, permission hardening, `verify`, and `restore`. |

---

## 2. Frontend & Security Preparation Summary

| Check | Status | Details |
|---|---|---|
| Production API base URL (`VITE_API_BASE_URL`) | **VERIFIED** | `client/src/api/http.ts` reads `VITE_API_BASE_URL` / `VITE_API_URL` and strips trailing slash. |
| No secrets in frontend `VITE_*` | **VERIFIED** | `Select-String` across `client/src/` confirmed zero secret/key usage in `VITE_*`. |
| SPA fallback templates | **VERIFIED** (config inspection) | `client/vercel.json`, `client/public/_redirects`, `client/nginx.conf.example` all present. |
| Security headers, CORS, Allowed Hosts, HSTS, CSP | **VERIFIED** | Verified in Phase 19 multi-worker staging run and Phase 18 pytest suite. |
| JWT revocation & production guards | **VERIFIED** | `revoked_tokens` + `token_version` + `validate_production_safety()` verified. |
