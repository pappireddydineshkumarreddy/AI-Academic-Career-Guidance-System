# CareerAI Phase 20 — Environment Variables Reference

**Date:** 2026-11-30  
**Templates:** [`.env.example`](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/.env.example), [`backend/.env.example`](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/backend/.env.example), [`client/.env.example`](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/client/.env.example)  
**Status:** **PREPARED** & **VERIFIED** (no real secrets included)

---

## 1. Backend Environment Variables

| Variable | Required in Staging/Prod | Description & Safe Staging Value |
|---|---|---|
| `ENVIRONMENT` | Yes | Set to `production` for staging/prod so strict startup guards, HSTS, and JSON logging engage. |
| `ALLOW_DEMO_MODE` | Yes | Must be `false` in staging/production (`validate_production_safety()` rejects `true`). |
| `ALLOW_UNVERIFIED_PASSWORD_RESET` | Yes | Must be `false` in staging/production (`validate_production_safety()` rejects `true`). |
| `DATABASE_URL` | Yes | PostgreSQL URI: `postgresql+psycopg://careerai:<strong-password>@<db-host>:5432/careerai?sslmode=require`. |
| `JWT_SECRET` | Yes | Random 48+ character secret (`python -c "import secrets; print(secrets.token_urlsafe(48))"`). Dev placeholders are rejected. |
| `JWT_EXPIRY_HOURS` | No (default `168`) | Standard session JWT lifetime in hours (`168` = 7 days; Remember Me uses 28 days). |
| `MODEL_VERSION` | No (default `rf-v2.1`) | Must remain `rf-v2.1` to load the preserved Random Forest artifacts. |
| `GEMINI_API_KEY` | Optional | Backend-only Google Gemini API key. Leave blank to use grounded deterministic fallback. |
| `GEMINI_MODEL` | No (default `gemini-2.5-flash`) | Gemini model identifier used by `gemini_advisor.py`. |
| `CORS_ORIGINS` | Yes | Comma-separated explicit HTTPS frontend origins (e.g., `https://staging.careerai.edu`). `*` is rejected. |
| `ALLOWED_HOSTS` | Yes | Comma-separated explicit backend hostnames for `TrustedHostMiddleware`. `*` is rejected. |
| `TRUSTED_PROXY_IPS` | Recommended | Comma-separated reverse-proxy IPs/CIDRs allowed to supply `X-Forwarded-For` (e.g., `127.0.0.1,::1,172.16.0.0/12`). |
| `ENABLE_HSTS` | Recommended (`true`) | Enables `Strict-Transport-Security: max-age=31536000; includeSubDomains` once TLS is active. |
| `LOG_FORMAT` | Recommended (`json`) | `json` emits structured JSON logs with `request_id`; `standard` for local dev. |
| `ADMIN_BOOTSTRAP_EMAIL` | First boot | Admin email used by `seed_database()` if no admin account exists yet. |
| `ADMIN_BOOTSTRAP_PASSWORD` | First boot | Strong 12+ char admin password for initial production/staging bootstrap. |
| `BACKUP_DIR` | Optional | Dedicated directory outside app code for backups (e.g., `/backups`). |

---

## 2. Database Connection Settings (`backend/app/database.py`)

| Dialect | Behavior | Verification Status |
|---|---|---|
| PostgreSQL (`postgresql+psycopg://...`) | Uses `create_engine(DB_URL, pool_pre_ping=True, future=True)` and `pg_advisory_lock(8842101)` for `cross_process_init_lock()`. | **VERIFIED** (code inspection) / **NOT VERIFIED** (live Postgres) |
| SQLite (`sqlite:///...`) | Enables `PRAGMA foreign_keys=ON`, `PRAGMA journal_mode=WAL`, `PRAGMA busy_timeout=5000`, `timeout=30`, and OS file locks (`msvcrt`/`fcntl`). | **VERIFIED** |

---

## 3. Frontend Environment Variables (`client/.env.example`)

| Variable | Description | Security Rule |
|---|---|---|
| `VITE_API_BASE_URL` | Deployed HTTPS backend URL without trailing slash (e.g., `https://api-staging.careerai.edu`). | Public build-time value only. **NEVER** place `GEMINI_API_KEY`, `JWT_SECRET`, or `DATABASE_URL` in `VITE_*` variables. |
