# CareerAI Phase 21D — Render Backend Deployment Report

**Date:** 2026-11-30  
**Target Service:** `careerai-api-staging` (Docker, `rootDir: backend`, `./Dockerfile`, `/api/health`)  
**Status:** **BLOCKED** (No Git remote / no Render CLI or Dashboard access)

---

## 1. Test Matrix

| Test Name | Expected Result | Actual Result | Status | Evidence | Remaining Issue |
|---|---|---|---|---|---|
| Deploy `careerai-api-staging` Docker Web Service on Render | Docker image builds and container boots | Not deployed — no Git repo/remote and no Render CLI/credentials | **BLOCKED** | `git remote -v` (`not a git repository`); `render` not found | Push repo to GitHub/GitLab and connect Render |
| Non-root runtime (`USER careerai`) | Container runs as non-root user `careerai` | Not verified on Render | **BLOCKED** | `backend/Dockerfile` configures `USER careerai` | Verify `id` in Render shell |
| Dynamic `$PORT` binding & `HEALTHCHECK` | Uvicorn binds `0.0.0.0:$PORT`; `/api/health` passes | Not verified on Render | **BLOCKED** | `Dockerfile` uses `${PORT:-8001}` | Verify on Render deploy |
| Prestart migration locking & multi-worker auth | `prestart.py` locks via `pg_advisory_lock`; 2+ workers share PG JWT revocation & rate limits | Not verified on Render PostgreSQL | **BLOCKED** | Multi-worker Uvicorn verified locally in Phase 19 on SQLite | Verify on Render with `WEB_CONCURRENCY=2` |
| CORS, `ALLOWED_HOSTS`, HTTPS, HSTS, CSP & log secret check | Strict headers enforced; zero secrets in Render logs | Not verified on Render | **BLOCKED** | Verified locally in Phase 19 | Verify on live `https://careerai-api-staging.onrender.com` |
