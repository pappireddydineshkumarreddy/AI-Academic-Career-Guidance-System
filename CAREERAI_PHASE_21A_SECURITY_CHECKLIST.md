# CareerAI Phase 21A — Staging Security Checklist

**Date:** 2026-11-30  
**Important Principle:** An unlisted `*.onrender.com` URL is **publicly reachable** and must be treated as untrusted internet exposure.

---

## 1. Security Controls Matrix

| Control | Staging Requirement | Status |
|---|---|---|
| **Staging Access Restrictions** | Disable demo login (`ALLOW_DEMO_MODE=false`) and unverified password reset (`ALLOW_UNVERIFIED_PASSWORD_RESET=false`); use dedicated staging test accounts only (no real student PII). | **VERIFIED** (guards) / **PREPARED** (`render.yaml`) |
| **Student / Admin Test Accounts** | Bootstrap a dedicated staging admin via `ADMIN_BOOTSTRAP_EMAIL` + strong `ADMIN_BOOTSTRAP_PASSWORD`; register disposable test student accounts with strong passwords. | **PREPARED** |
| **CORS Allowlist** | Set `CORS_ORIGINS` strictly to `https://<staging-frontend>.onrender.com` (never `*`). | **VERIFIED** (startup guard) |
| **Allowed Hosts** | Set `ALLOWED_HOSTS` strictly to `<staging-backend>.onrender.com` for `TrustedHostMiddleware`. | **VERIFIED** (startup guard) |
| **HTTPS & Trusted Proxy** | Render terminates TLS at the edge and forwards `X-Forwarded-For` / `X-Forwarded-Proto`; set `TRUSTED_PROXY_IPS` & `FORWARDED_ALLOW_IPS` to Render internal ranges (`127.0.0.1,10.0.0.0/8,100.64.0.0/10,172.16.0.0/12`). | **PREPARED** (`render.yaml`) / **NOT VERIFIED** (Render edge) |
| **HSTS & CSP** | Backend sets `Strict-Transport-Security` (`ENABLE_HSTS=true`) and `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'; base-uri 'none'` on `/api/`. | **VERIFIED** (Phase 19 staging workers) |
| **Secret Management** | Store `JWT_SECRET`, `GEMINI_API_KEY`, `DATABASE_URL`, and `ADMIN_BOOTSTRAP_PASSWORD` exclusively in Render Dashboard Secret Env Vars (never in git or `VITE_*`). | **PREPARED** |
| **Database Access Restrictions** | Use Render **Internal Database URL** so DB traffic stays on Render's private network; if External URL is temporarily used for initial migration, require `sslmode=require` and restrict/rotate credentials afterward. | **PREPARED** |
| **Backup & Recovery** | Enable Render PostgreSQL backups/snapshots or scheduled `pg_dump` with SHA-256 verification; test restore on a disposable staging DB before any production promotion. | **PREPARED** (documented in Phase 20) / **NOT VERIFIED** (Render PG) |
