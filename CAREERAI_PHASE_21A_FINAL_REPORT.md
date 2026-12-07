# CareerAI Phase 21A — Final Render Staging Preparation Report

**Date:** 2026-11-30  
**Phase:** 21A — Render Staging Configuration Preparation (Preparation Only; No Deployment)

---

## 1. Executive Summary

CareerAI is **PREPARED** for Render staging deployment using:
- **Backend:** Render Docker Web Service (`careerai-api-staging`, `rootDir: backend`, `Dockerfile`, `prestart.py` + `uvicorn`)
- **Database:** Render PostgreSQL (`careerai-staging-db`, same region, Internal Database URL)
- **Frontend:** Render Static Site (`careerai-web-staging`, `rootDir: client`, `npm ci && npm run build`, `dist`, `/* -> /index.html` rewrite)
- **AI Provider:** Google Gemini (`gemini-2.5-flash`, `x-goog-api-key` header, backend-only `GEMINI_API_KEY`)

No deployment or Render build was triggered, no external Gemini calls were made, and the primary SQLite database and `rf-v2.1` model artifacts remain completely untouched.

---

## 2. Classification Summary

| Area | Status | Notes |
|---|---|---|
| [`render.yaml`](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/render.yaml) updated for Render Docker + Static Site + PG | **PREPARED** | Replaced legacy `runtime: python` and added `careerai-web-staging` SPA rewrite + security env vars. |
| [`backend/Dockerfile`](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/backend/Dockerfile) & [`backend/.dockerignore`](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/backend/.dockerignore) | **VERIFIED** (config) / **BLOCKED** (local Docker build) | Non-root `careerai`, dynamic `$PORT`, `HEALTHCHECK`, `prestart.py` before `uvicorn`, SQLite/secrets excluded. |
| PostgreSQL migration plan (25 tables, `alembic upgrade head`, `verify_postgres_staging.py`) | **PREPARED** / **NOT VERIFIED** (live Render PG) | Driver `psycopg[binary]==3.2.4` and URL normalization verified; live Render Postgres execution pending. |
| Gemini `x-goog-api-key` & student privacy | **VERIFIED** (code) / **NOT VERIFIED** (live API) | Key read only from backend env; PII stripped; live inference test documented for post-deploy. |
| Frontend Vite build & Render SPA fallback | **VERIFIED** (local build) / **NOT VERIFIED** (live Render Static) | `npm ci && npm run build` → `dist`, `VITE_API_BASE_URL` only, `/* -> /index.html` rewrite. |
| Staging security controls | **PREPARED** / **VERIFIED** (app guards) | Strict CORS/AllowedHosts, HSTS, CSP, proxy IP ranges, non-secret `/api/health`. |
| Primary DB & `rf-v2.1` preservation | **VERIFIED** | `513` colleges (`1–513`), primary DB and RF artifacts untouched. |

---

## 3. Exact Render Dashboard Settings Required From User

When ready to provision Render staging:
1. **Render PostgreSQL (`careerai-staging-db`)**:
   - Create in the **exact same region** as `careerai-api-staging` (e.g., Oregon or Singapore).
   - Copy its **Internal Database URL** for `careerai-api-staging` (`DATABASE_URL`).
2. **Backend Docker Web Service (`careerai-api-staging`)**:
   - **Runtime:** Docker | **Root Directory:** `backend` | **Dockerfile Path:** `./Dockerfile`
   - **Health Check Path:** `/api/health`
   - **Secret / Manual Env Vars to enter in Render Dashboard:**
     - `GEMINI_API_KEY`: `<your-private-gemini-api-key>`
     - `CORS_ORIGINS`: `https://<your-frontend-service>.onrender.com`
     - `ALLOWED_HOSTS`: `<your-backend-service>.onrender.com`
     - `ADMIN_BOOTSTRAP_EMAIL`: `<staging-admin-email>`
     - `ADMIN_BOOTSTRAP_PASSWORD`: `<strong-12+-char-password>`
     - (`ENVIRONMENT=production`, `ALLOW_DEMO_MODE=false`, `ALLOW_UNVERIFIED_PASSWORD_RESET=false`, `ENABLE_HSTS=true`, `LOG_FORMAT=json`, `JWT_SECRET` auto-generated, `TRUSTED_PROXY_IPS`, `FORWARDED_ALLOW_IPS`, `GEMINI_MODEL=gemini-2.5-flash`, `MODEL_VERSION=rf-v2.1` are pre-configured in `render.yaml`.)
3. **Frontend Static Site (`careerai-web-staging`)**:
   - **Root Directory:** `client` | **Build Command:** `npm ci && npm run build` | **Publish Directory:** `dist`
   - **Rewrite Rule:** Source `/*` → Destination `/index.html` (Action: `Rewrite`)
   - **Env Var:** `VITE_API_BASE_URL=https://<your-backend-service>.onrender.com`

---

## 4. Phase 21A Reports Created

1. [CAREERAI_PHASE_21A_RENDER_CONFIGURATION.md](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/CAREERAI_PHASE_21A_RENDER_CONFIGURATION.md)
2. [CAREERAI_PHASE_21A_POSTGRES_MIGRATION_PLAN.md](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/CAREERAI_PHASE_21A_POSTGRES_MIGRATION_PLAN.md)
3. [CAREERAI_PHASE_21A_GEMINI_CONFIGURATION.md](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/CAREERAI_PHASE_21A_GEMINI_CONFIGURATION.md)
4. [CAREERAI_PHASE_21A_FRONTEND_CONFIGURATION.md](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/CAREERAI_PHASE_21A_FRONTEND_CONFIGURATION.md)
5. [CAREERAI_PHASE_21A_SECURITY_CHECKLIST.md](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/CAREERAI_PHASE_21A_SECURITY_CHECKLIST.md)
6. [CAREERAI_PHASE_21A_FINAL_REPORT.md](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/CAREERAI_PHASE_21A_FINAL_REPORT.md)
