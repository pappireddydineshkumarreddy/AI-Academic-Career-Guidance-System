# Production Environment Variables — CareerAI

Keep **frontend** (`VITE_*`) and **backend** private environment variables strictly separated. Never expose secrets in `VITE_*` variables, frontend code, Git repositories, logs, or screenshots.

---

## 1. Frontend (Vercel Project Environment Variables)

| Variable | Value Format | Required | Notes |
| :--- | :--- | :--- | :--- |
| `VITE_API_BASE_URL` | `https://your-backend-host.example.com` | **Yes** | No trailing slash; used by `client/src/api/http.ts` |

---

## 2. Backend (Render / Railway / Docker Environment Variables)

| Variable | Production Value | Required | Purpose |
| :--- | :--- | :--- | :--- |
| `ENVIRONMENT` | `production` | **Yes** | Enforces strict security startup checks, disables `/docs` & demo mode |
| `ALLOW_DEMO_MODE` | `false` | **Yes** | Disables `POST /api/auth/demo` (`HTTP 403`) & hides login demo links |
| `DATABASE_URL` | `postgresql+psycopg://...` | **Yes** | Managed PostgreSQL connection URL (auto-normalizes `postgres://`) |
| `JWT_SECRET` | Random `>= 32` char token | **Yes** | Signs HS256 access tokens (`openssl rand -hex 32`) |
| `JWT_ALGORITHM` | `HS256` | No | Default `HS256` |
| `JWT_EXPIRY_HOURS` | `168` | No | Token lifetime (`Remember me` multiplies by 4) |
| `CORS_ORIGINS` | `https://your-app.vercel.app` | **Yes** | Comma-separated explicit origins; `*` is rejected in production |
| `ADMIN_BOOTSTRAP_EMAIL` | `admin@yourdomain.edu` | Initial Setup | Email for initial production administrator account |
| `ADMIN_BOOTSTRAP_PASSWORD` | Strong `>= 12` char secret | Initial Setup | Used once if zero `admin` accounts exist; rotate/unset after first login |
| `GEMINI_API_KEY` | Google Gemini API Key | Optional | Enables live Google Gemini counselor & prediction explanations; grounded fallback runs when unset |
| `GEMINI_MODEL` | `gemini-2.5-flash` | No | Gemini REST API model identifier |
| `MODEL_VERSION` | `rf-v2.1` | No | Scikit-learn Random Forest artifact tag |
| `BACKUP_DIR` | `/mnt/backups` | SQLite only | External backup mount outside `backend/` for `scripts/backup_db.py` |
