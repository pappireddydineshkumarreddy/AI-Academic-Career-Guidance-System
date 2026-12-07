# Production Deployment Checklist — CareerAI

Complete all items below before exposing CareerAI on a public network:

## 1. Security & Secrets
- [ ] Set `ENVIRONMENT=production` and `ALLOW_DEMO_MODE=false` in runtime environment variables.
- [ ] Set `JWT_SECRET` to a cryptographically random string (`>= 32` characters; never reuse development placeholder secrets).
- [ ] Configure explicit HTTPS domain(s) in `CORS_ORIGINS` (wildcards `*` are blocked in production startup).
- [ ] Set `ADMIN_BOOTSTRAP_EMAIL` and a strong `ADMIN_BOOTSTRAP_PASSWORD` (`>= 12` characters) for initial production admin seeding, then rotate/remove the plaintext bootstrap variable once created.
- [ ] Confirm `client/dist/` static bundle contains zero API keys or internal secrets (`Select-String` / secret scan).
- [ ] Serve frontend & API behind TLS/HTTPS reverse proxy (Nginx / Caddy / Cloud Load Balancer) with HSTS enabled.

## 2. Database, Migrations & Backups
- [ ] Run `alembic upgrade head` against target production database before starting app processes.
- [ ] Configure `BACKUP_DIR` on an external disk/mount outside the primary application directory (or managed PostgreSQL PITR / `pg_dump`).
- [ ] Schedule automated `scripts/backup_db.py backup --keep 14` (or `pg_dump`) and test restore verification periodically.

## 3. AI & ML Readiness
- [ ] Decide on `GEMINI_API_KEY`: set valid backend-only key for live Google Gemini responses, OR verify grounded fallback behavior meets product requirements (`gemini_configured` visible via `/api/health`).
- [ ] Confirm Random Forest model artifact (`backend/app/ml/artifacts/career_rf_rf-v2.1.joblib` + `.json`) is present on deployment image.
- [ ] Confirm UI benchmark disclosures (`97.81%` synthetic held-out accuracy) remain intact.

## 4. Verification Before Cutover
- [ ] `pytest tests -v` passes with `0` failures/errors.
- [ ] `npm.cmd --prefix client run build` exits `0`.
- [ ] `GET /api/health` returns `status: "ok"`, `environment: "production"`, and `demo_enabled: false`.
- [ ] Verify `/docs` returns `404` and `POST /api/auth/demo` returns `403` in production mode.
