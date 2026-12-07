# CareerAI Phase 21A — Render Staging Configuration Report

**Date:** 2026-11-30  
**Scope:** Render Docker Web Service & Static Site configuration (Preparation only; no deployment triggered).

---

## 1. Inspected Repository Paths

| Artifact | Path | Status |
|---|---|---|
| Render Blueprint | [`render.yaml`](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/render.yaml) | **PREPARED** (updated from legacy `runtime: python` to `runtime: docker` + Static Site + Render Postgres) |
| Backend Dockerfile | [`backend/Dockerfile`](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/backend/Dockerfile) | **VERIFIED** (config inspection) / **NOT VERIFIED** (Render Docker build) |
| Backend Dockerignore | [`backend/.dockerignore`](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/backend/.dockerignore) | **VERIFIED** (excludes `.venv`, `.env*`, `data/*.db*`, `backups/`, `tests/`) |
| Prestart Script | [`backend/scripts/prestart.py`](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/backend/scripts/prestart.py) | **VERIFIED** (runs `alembic upgrade head` + `seed_database` + `get_model_bundle` under `cross_process_init_lock`) |
| Health Endpoint | `GET /api/health` in [`backend/app/main.py`](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/backend/app/main.py) | **VERIFIED** |

---

## 2. Exact Render Docker Web Service Settings

| Setting | Exact Value | Verification Status |
|---|---|---|
| Service Type | Web Service (`runtime: docker`) | **PREPARED** (`render.yaml`) |
| Name | `careerai-api-staging` | **PREPARED** |
| Root Directory (`rootDir`) | `backend` | **VERIFIED** |
| Dockerfile Path | `./Dockerfile` (relative to `backend/`) | **VERIFIED** |
| Docker Command | Uses `Dockerfile` `CMD`: `sh -c "python scripts/prestart.py && uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8001} --workers ${WEB_CONCURRENCY:-1} --proxy-headers --forwarded-allow-ips=${FORWARDED_ALLOW_IPS:-127.0.0.1}"` | **VERIFIED** (config) |
| Host Binding & Dynamic Port | `--host 0.0.0.0 --port ${PORT:-8001}` | **VERIFIED** (matches Render dynamic `$PORT`) |
| Non-Root Runtime | `USER careerai` (`backend/Dockerfile` line 17) | **VERIFIED** (config) / **NOT VERIFIED** (container runtime) |
| Health Check Path | `/api/health` (Render HTTP health check + Docker `HEALTHCHECK` using `os.environ.get('PORT', '8001')`) | **VERIFIED** (config) / **NOT VERIFIED** (Render runtime) |
| Concurrent Worker Migration Safety | `prestart.py` runs once under `pg_advisory_lock(8842101)` before `uvicorn` forks `--workers ${WEB_CONCURRENCY}`; `main.py` production `lifespan` skips migrations/seeding. | **VERIFIED** (code inspection & local `prestart.py` run) / **NOT VERIFIED** (live Postgres `pg_advisory_lock`) |

---

## 3. Required Render Dashboard Settings (Backend)

| Env Var | Value / Action in Render Dashboard |
|---|---|
| `ENVIRONMENT` | `production` |
| `ALLOW_DEMO_MODE` | `false` |
| `ALLOW_UNVERIFIED_PASSWORD_RESET` | `false` |
| `ENABLE_HSTS` | `true` |
| `LOG_FORMAT` | `json` |
| `WEB_CONCURRENCY` | `2` (or `1` on starter/free RAM-constrained plan) |
| `DATABASE_URL` | Link to **Internal Database URL** of same-region Render PostgreSQL |
| `JWT_SECRET` | Auto-generated 48+ char secret (`generateValue: true`) |
| `GEMINI_API_KEY` | Paste private Gemini key as Secret Env Var (never commit) |
| `GEMINI_MODEL` | `gemini-2.5-flash` |
| `MODEL_VERSION` | `rf-v2.1` |
| `CORS_ORIGINS` | `https://<staging-frontend-domain>.onrender.com` |
| `ALLOWED_HOSTS` | `<staging-backend-service>.onrender.com` |
| `TRUSTED_PROXY_IPS` | `127.0.0.1,::1,10.0.0.0/8,100.64.0.0/10,172.16.0.0/12` |
| `FORWARDED_ALLOW_IPS` | `127.0.0.1,10.0.0.0/8,100.64.0.0/10,172.16.0.0/12` |
| `ADMIN_BOOTSTRAP_EMAIL` | Staging admin email (e.g. `admin@guidance.edu`) |
| `ADMIN_BOOTSTRAP_PASSWORD` | Strong 12+ char staging admin password |
