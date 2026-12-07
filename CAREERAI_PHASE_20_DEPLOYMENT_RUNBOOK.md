# CareerAI Phase 20 — External Staging Deployment Runbook

**Date:** 2026-11-30  
**Target:** Isolated external staging environment (NOT public production).

---

## 1. Pre-Flight Checklist

- [ ] Provision disposable PostgreSQL 16 database with TLS (`sslmode=require`) and persistent storage.
- [ ] Generate strong 48+ char `JWT_SECRET` and strong `ADMIN_BOOTSTRAP_PASSWORD`.
- [ ] Confirm `ENVIRONMENT=production`, `ALLOW_DEMO_MODE=false`, `ALLOW_UNVERIFIED_PASSWORD_RESET=false`.
- [ ] Set explicit `CORS_ORIGINS`, `ALLOWED_HOSTS`, and `TRUSTED_PROXY_IPS` (no `*` wildcards).
- [ ] Confirm `client/.env` (or Vercel/Netlify env) sets `VITE_API_BASE_URL` to the staging HTTPS API URL with zero secrets.

---

## 2. Backend Staging Deployment Sequence

1. **Build & verify Docker image:**
   ```bash
   docker build -t careerai-backend:staging ./backend
   docker run --rm careerai-backend:staging id   # Expect uid/gid for careerai (non-root)
   ```
2. **Apply migrations & migrate 25 tables (if seeding from existing SQLite):**
   ```bash
   DATABASE_URL="<STAGING_POSTGRES_URL>" python -m alembic -c backend/alembic.ini upgrade head
   python backend/scripts/migrate_sqlite_to_postgres.py --sqlite-path backend/data/careerai.db --postgres-url "<STAGING_POSTGRES_URL>"
   DATABASE_URL="<STAGING_POSTGRES_URL>" python backend/scripts/verify_postgres_staging.py
   ```
3. **Start multi-worker staging stack (`WEB_CONCURRENCY=2`+):**
   ```bash
   docker compose up -d
   docker compose ps   # Wait for postgres and backend HEALTHCHECK = healthy
   ```
4. **Verify health & security headers behind HTTPS reverse proxy (`client/nginx.conf.example`):**
   ```bash
   curl -i https://<STAGING_API_HOST>/api/health
   ```
   Confirm `200 OK`, `demo_enabled: false`, `model_version: "rf-v2.1"`, `Strict-Transport-Security`, `Content-Security-Policy`, `X-Request-ID`, and no secrets in response or `docker compose logs backend`.

---

## 3. Frontend Staging Deployment Sequence

1. Build bundle with staging API URL:
   ```bash
   cd client
   VITE_API_BASE_URL=https://<STAGING_API_HOST> npm ci && npm run build
   ```
2. Deploy `client/dist/` to staging host (Vercel using `client/vercel.json`, Netlify using `client/public/_redirects`, or Nginx using `client/nginx.conf.example`).
3. Verify deep-link SPA routing (`/overview`, `/colleges`, `/admin`) returns `200` and renders without 404s.

---

## 4. Post-Deploy Staging Smoke Tests

- [ ] Register test student, login, refresh page, logout → verify old JWT returns `401`.
- [ ] Change password → verify previous JWTs return `401` across workers.
- [ ] Verify `/colleges` shows all 513 colleges (`IDs 1–513`) and `/predict` runs `rf-v2.1`.
- [ ] Verify `/api/auth/demo` and `/api/auth/forgot-password` return `403`.
- [ ] Verify backup + restore test on staging PostgreSQL before approving any public launch.
