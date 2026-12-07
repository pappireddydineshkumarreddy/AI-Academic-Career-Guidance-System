# CareerAI Render Deployment Runbook (Staging)

**Date:** 2026-11-30  
**Scope:** Exact steps to push to private GitHub and deploy Render staging (`careerai-api-staging`, `careerai-web-staging`, `careerai-staging-db`). Do NOT deploy to production or announce URLs publicly.

---

## Step 1 — Push to Private GitHub Repository (`CareerAI`)

1. Create a **new Private** GitHub repository named `CareerAI` (empty, no README/license/.gitignore).
2. In PowerShell at `C:\Users\dines\Desktop\ai acedamic and career`:
   ```powershell
   git config user.name "<Your Name>"
   git config user.email "<your-email@example.com>"
   git commit -m "chore: prepare CareerAI for private Render staging"
   git remote add origin https://github.com/<YOUR_GITHUB_USERNAME>/CareerAI.git
   git push -u origin main
   ```

---

## Step 2 — Provision Render Blueprint (`render.yaml`)

In Render Dashboard → **New → Blueprint** → connect private `CareerAI` repo (`main` branch). Verify the Blueprint creates:
- `careerai-staging-db` (Render PostgreSQL, same region as backend)
- `careerai-api-staging` (Docker Web Service, `rootDir: backend`, `dockerfilePath: ./Dockerfile`, `healthCheckPath: /api/health`)
- `careerai-web-staging` (Static Site, `rootDir: client`, `npm ci && npm run build`, `dist`, `/* -> /index.html` rewrite)

---

## Step 3 — Required Render Dashboard Environment Variables

### Backend (`careerai-api-staging`)
- **Pre-configured in `render.yaml`:** `ENVIRONMENT=production`, `ALLOW_DEMO_MODE=false`, `ALLOW_UNVERIFIED_PASSWORD_RESET=false`, `ENABLE_HSTS=true`, `LOG_FORMAT=json`, `WEB_CONCURRENCY=2`, `DATABASE_URL` (Internal DB URL), `JWT_SECRET` (auto-generated), `GEMINI_MODEL=gemini-2.5-flash`, `MODEL_VERSION=rf-v2.1`, `TRUSTED_PROXY_IPS`, `FORWARDED_ALLOW_IPS`.
- **Set manually in Render Dashboard (`sync: false`):**
  - `GEMINI_API_KEY`: `<your-private-gemini-api-key>`
  - `CORS_ORIGINS`: `https://<careerai-web-staging-domain>.onrender.com`
  - `ALLOWED_HOSTS`: `<careerai-api-staging-domain>.onrender.com`
  - `ADMIN_BOOTSTRAP_EMAIL`: `<staging-admin-email>`
  - `ADMIN_BOOTSTRAP_PASSWORD`: `<strong-12+-char-password>`

### Frontend (`careerai-web-staging`)
- **Set manually in Render Dashboard (`sync: false`):**
  - `VITE_API_BASE_URL`: `https://<careerai-api-staging-domain>.onrender.com` (no trailing slash)

---

## Step 4 — Post-Deploy Verification

1. Check `GET https://<careerai-api-staging-domain>.onrender.com/api/health` → `200 OK`, `environment: "production"`, `demo_enabled: false`, `model_version: "rf-v2.1"`, `gemini_configured: true`.
2. Run `verify_postgres_staging.py` in Render shell (see `CAREERAI_POSTGRES_STAGING_INITIALIZATION.md`).
3. Run `test_gemini_staging.py` (see `CAREERAI_GEMINI_STAGING_TEST_PLAN.md`).
4. Verify nested SPA routes (`/overview`, `/colleges`, `/admin`) refresh with `200 OK` on `careerai-web-staging`.
5. Clear `ADMIN_BOOTSTRAP_PASSWORD` from Render Dashboard after verifying initial admin login.
