# CareerAI Phase 19 — Stage 1: Environment Readiness Report

**Date:** 2026-11-30  
**Host OS:** Windows  
**Workspace:** `c:\Users\dines\Desktop\ai acedamic and career`

---

## 1. Tool & Dependency Inventory

| Dependency | Expected For | Availability | Status |
|---|---|---|---|
| `docker` | Stage 2 container build & runtime verification | Not found on PATH; `C:\Program Files\Docker` does not exist | **BLOCKED** |
| `docker-compose` | Stage 2/3/5 multi-container Postgres + backend stack | Not found on PATH | **BLOCKED** |
| `psql` / `pg_isready` / `pg_ctl` | Stage 3 disposable PostgreSQL server | Not found on PATH; `C:\Program Files\PostgreSQL` does not exist | **BLOCKED** |
| `psycopg` / `psycopg2` | Stage 3 Python PostgreSQL driver | Declared in `backend/requirements.txt` (`psycopg[binary]==3.2.4`), not installed in `backend/.venv` | **NOT VERIFIED** |
| `nginx` / `caddy` | Stage 5 live reverse proxy & TLS termination | Not found on PATH | **BLOCKED** |
| `openssl` | TLS / certificate inspection | Found at `C:\Program Files\Git\usr\bin\openssl.exe` | **PASSED** |
| `python` | Backend runtime & verification | Found (`Python 3.12.10` in `backend/.venv`) | **PASSED** |
| `uvicorn` / `fastapi` / `sqlalchemy` / `alembic` | Multi-worker ASGI staging & migrations | Installed (`uvicorn 0.34.0`, `fastapi 0.115.6`, `sqlalchemy 2.0.37`, `alembic 1.14.1`) | **PASSED** |
| `node` / `npm` | Stage 6 frontend production build | Found (`node.exe`, `npm.ps1`) | **PASSED** |

---

## 2. Environment & Deployment Configuration Files

| Artifact | Purpose | Status |
|---|---|---|
| `backend/Dockerfile` | Non-root container build, HEALTHCHECK, `prestart.py` | **PASSED** (present & inspected; runtime **BLOCKED**) |
| `docker-compose.yml` | Postgres 16 + backend reference stack | **PASSED** (present & inspected; runtime **BLOCKED**) |
| `backend/Procfile` | `release: python scripts/prestart.py` + `web: uvicorn ...` | **PASSED** (present & inspected) |
| `backend/.env.example` | Production & staging env var template | **PASSED** (present & inspected) |
| `client/vercel.json` | Vercel SPA rewrite + security headers | **PASSED** (present & inspected) |
| `client/public/_redirects` | Netlify SPA fallback | **PASSED** (present & inspected) |
| `client/nginx.conf.example` | Reference Nginx TLS + SPA + `/api/` proxy config | **PASSED** (present & inspected; runtime **BLOCKED**) |

---

## 3. Summary & Impact

- **Available locally:** Python 3.12.10 venv, Uvicorn, FastAPI, SQLAlchemy, Alembic, Node/npm, OpenSSL. This enabled live multi-worker HTTP staging verification against a disposable SQLite database, full backend regression (50 tests), and frontend production build.
- **Unavailable locally:** Docker, Docker Compose, PostgreSQL server, `psycopg` driver in `.venv`, and Nginx/Caddy. All checks requiring those external binaries are honestly classified as **BLOCKED** or **NOT VERIFIED** in the subsequent Phase 19 reports.
