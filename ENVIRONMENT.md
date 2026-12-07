# Environment Configuration — CareerAI

Configuration is managed via `backend/app/config.py` (`pydantic-settings` loading `backend/.env` or process environment variables). Never commit `.env` files or secrets to version control.

## Variables Reference

| Variable | Default (`development`) | Production Requirement | Description |
| :--- | :--- | :--- | :--- |
| `ENVIRONMENT` | `development` | `production` | Enables strict startup validation, disables `/docs`, `/redoc`, `/api/auth/demo`, and unverified self-service password resets |
| `ALLOW_DEMO_MODE` | `true` | `false` (enforced) | Must be `false` when `ENVIRONMENT=production`; startup refuses to boot otherwise |
| `DATABASE_URL` | `sqlite:///./data/careerai.db` | PostgreSQL URL or secured SQLite path | SQLAlchemy database connection string |
| `JWT_SECRET` | Dev placeholder | Random `>= 32` char high-entropy secret | HS256 signing secret; startup refuses default/short secrets in production |
| `JWT_ALGORITHM` | `HS256` | `HS256` | JWT signing algorithm |
| `JWT_EXPIRY_HOURS` | `168` | `24`–`168` recommended | Standard token TTL (`Remember me` extends 4x) |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Explicit HTTPS domain list | Comma-separated origins; `*` or blank refused in production |
| `ADMIN_BOOTSTRAP_EMAIL` | `admin@guidance.edu` | Institutional admin email | Email used when bootstrapping the first admin in production |
| `ADMIN_BOOTSTRAP_PASSWORD` | `""` | `>= 12` char strong password on initial setup | Used only once if zero `admin` rows exist in production; remove from runtime env after bootstrap if desired |
| `BACKUP_DIR` | `""` (defaults to `<repo>/backups`) | Dedicated external backup mount | Directory outside `backend/` used by `scripts/backup_db.py` |
| `GEMINI_API_KEY` | `""` | Google AI Studio API key (optional) | If omitted, counselor and prediction explanations transparently use grounded local fallback |
| `GEMINI_MODEL` | `gemini-2.5-flash` | `gemini-2.5-flash` | Target Gemini REST API model |
| `MODEL_VERSION` | `rf-v2.1` | `rf-v2.1` | Random Forest artifact tag |
