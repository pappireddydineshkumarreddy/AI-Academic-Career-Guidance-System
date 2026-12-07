# CareerAI Phase 20 — Docker Configuration Report

**Date:** 2026-11-30  
**Files:** [`backend/Dockerfile`](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/backend/Dockerfile), [`backend/.dockerignore`](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/backend/.dockerignore), [`docker-compose.yml`](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/docker-compose.yml)

---

## 1. Docker Configuration Checklist

| Requirement | Implementation | Status |
|---|---|---|
| Non-root user | `groupadd --system careerai` + `useradd --system ... careerai` + `USER careerai` (`backend/Dockerfile` lines 8, 17). | **VERIFIED** (config) / **NOT VERIFIED** (runtime) |
| `HEALTHCHECK` | Polls `http://127.0.0.1:${PORT:-8001}/api/health` every 30s (`start-period=25s`, `retries=3`). | **VERIFIED** (config) / **NOT VERIFIED** (runtime) |
| Excludes local secrets | `backend/.dockerignore` excludes `.env` and `.env.*` (keeping `.env.example`). | **PREPARED** |
| Excludes SQLite DBs, backups & dev artifacts | `backend/.dockerignore` excludes `.venv/`, `data/*.db*`, `backups/`, `.pytest_cache/`, `__pycache__/`, `tests/`. | **PREPARED** |
| Preserves ML artifacts in image | `app/ml/artifacts/career_rf_rf-v2.1.joblib` and `.json` are included via `COPY . .` (not ignored). | **VERIFIED** (config) |
| Production env var support | `docker-compose.yml` requires `POSTGRES_PASSWORD`, `JWT_SECRET`, `CORS_ORIGINS`, `ALLOWED_HOSTS`, `ADMIN_BOOTSTRAP_PASSWORD`. | **VERIFIED** (config) |
| Prestart migration & no concurrent migrations | `CMD` runs `python scripts/prestart.py` (which holds `cross_process_init_lock`) before launching `uvicorn --workers ${WEB_CONCURRENCY:-1}`. Production `lifespan` in `main.py` skips migrations/seeding. | **VERIFIED** (config & local prestart) |
| Container security hardening (`docker-compose.yml`) | `security_opt: [no-new-privileges:true]`, `cap_drop: [ALL]`, Postgres `service_healthy` dependency. | **VERIFIED** (config) / **BLOCKED** (runtime) |
| Actual `docker build` & `docker compose up` | Docker is not installed on the local Windows host. | **BLOCKED** |

---

## 2. External Verification Commands (Run on Staging Docker Host)

```bash
# 1. Build production backend image
docker build -t careerai-backend:staging ./backend

# 2. Confirm SQLite DBs, .env, and .venv were NOT baked into the image
docker run --rm careerai-backend:staging ls -la /app /app/data

# 3. Confirm non-root user
docker run --rm careerai-backend:staging id

# 4. Boot full staging stack (PostgreSQL 16 + backend)
docker compose up -d --build
docker compose ps
```
