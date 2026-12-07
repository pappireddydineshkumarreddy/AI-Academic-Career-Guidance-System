# CareerAI Phase 21B — Render Blueprint & Admin Bootstrap Security Review

**Date:** 2026-11-30  
**Files Reviewed:** [`render.yaml`](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/render.yaml), [`backend/app/seed.py`](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/backend/app/seed.py), [`backend/app/config.py`](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/backend/app/config.py)

---

## 1. Render Blueprint Security Review (`render.yaml`)

| Check | Status | Findings |
|---|---|---|
| `JWT_SECRET` securely generated or supplied | **VERIFIED** | `render.yaml` uses `generateValue: true` (Render generates a high-entropy random secret) and `validate_production_safety()` rejects `<32` char or dev secrets. |
| No hardcoded secrets or passwords | **VERIFIED** | `GEMINI_API_KEY` and `ADMIN_BOOTSTRAP_PASSWORD` use `sync: false` (entered manually in Render Dashboard, never committed). |
| No placeholder values accidentally deployed | **VERIFIED** | `validate_production_safety()` rejects `DEV_FALLBACK_SECRET`, `"change-this"`, `ALLOW_DEMO_MODE=true`, `ALLOW_UNVERIFIED_PASSWORD_RESET=true`, and wildcard `CORS_ORIGINS=*` / `ALLOWED_HOSTS=*`. |
| No production database referenced | **VERIFIED** | `render.yaml` references only `careerai-staging-db` (`databaseName: careerai`, `user: careerai_user`). |
| No unintended automatic deployment | **VERIFIED** | Blueprint has not been applied to Render; nothing is deployed. |
| Frontend & backend URLs independently configurable | **VERIFIED** | `CORS_ORIGINS`, `ALLOWED_HOSTS` (backend), and `VITE_API_BASE_URL` (frontend) all use `sync: false`. |
| Gemini key remains backend-only | **VERIFIED** | `GEMINI_API_KEY` is only in `careerai-api-staging`; `careerai-web-staging` only has `VITE_API_BASE_URL`. |

### Resources That Applying `render.yaml` Would Create
1. **Docker Web Service:** `careerai-api-staging` (`rootDir: backend`, `dockerfilePath: ./Dockerfile`).
2. **Static Site:** `careerai-web-staging` (`rootDir: client`, `staticPublishPath: ./dist`, SPA rewrite `/* -> /index.html`).
3. **PostgreSQL Database:** `careerai-staging-db` (`databaseName: careerai`, `user: careerai_user`, `plan: free`).

---

## 2. Staging Database Security Checks

| Check | Status | Notes |
|---|---|---|
| Internal Database URL usage | **PREPARED** | `render.yaml` uses `fromDatabase.property: connectionString` (Render's Internal Database URL, same region). |
| TLS / database connection requirements | **PREPARED** / **NOT VERIFIED** (live Render PG) | Internal Render network is private; any temporary external connection must use `?sslmode=require`. |
| Restricted external access | **PREPARED** | After initial setup, do not expose or share External Database URL; rotate password if used externally. |
| Connection pool sizing for multiple workers | **VERIFIED** (config) / **NOT VERIFIED** (live PG) | `database.py` uses SQLAlchemy default `QueuePool` (`pool_size=5`, `max_overflow=10`, `pool_pre_ping=True`). With `WEB_CONCURRENCY=2`, max connections = `2 * 15 = 30`. On Render Free Postgres (connection-limited), keep `WEB_CONCURRENCY=1` or `2` and monitor active connections. |

---

## 3. Admin Bootstrap Safety (`backend/app/seed.py`)

| Check | Status | Code Evidence (`seed.py` lines 77–93) |
|---|---|---|
| Bootstrap only runs when appropriate | **VERIFIED** | Runs only if `db.query(User).filter(User.role == "admin").first()` is `None`. In production, requires `len(ADMIN_BOOTSTRAP_PASSWORD.strip()) >= 12` (never seeds `"admin1234"`). |
| Pre-existing admin cannot be overwritten | **VERIFIED** | `if not admin_user:` guard skips creation if any admin already exists. |
| Password hashed securely | **VERIFIED** | Uses `hash_password(bootstrap_pw)` (PBKDF2-SHA256). |
| Bootstrap credentials not logged | **VERIFIED** | Neither `ADMIN_BOOTSTRAP_EMAIL` nor `ADMIN_BOOTSTRAP_PASSWORD` is logged anywhere in `seed.py` or `prestart.py`. |
| Safe handling after initial setup | **VERIFIED** | Once created, subsequent boots skip bootstrap; `ADMIN_BOOTSTRAP_PASSWORD` can be cleared from Render Dashboard after initial admin login is confirmed. |
