# Backend Cloud Deployment & PostgreSQL Migration Guide — CareerAI

**Important:** Do **not** host the FastAPI backend + SQLite database inside Vercel serverless functions, because Vercel's filesystem is ephemeral and resets stored SQLite data across invocations. Deploy `backend/` on a persistent container/Python host (**Render**, **Railway**, **Fly.io**, or VM with **Docker**) backed by **Managed PostgreSQL**.

---

## 1. Included Deployment Artifacts
- `backend/Procfile` — `web: alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8001}`
- `backend/Dockerfile` — Python `3.12-slim` container installing `requirements.txt` (including `psycopg[binary]==3.2.4`) and launching Alembic + Uvicorn
- `render.yaml` — Ready-to-deploy Render blueprint provisioning a Python web service (`careerai-api`) + Managed PostgreSQL instance (`careerai-db`)

---

## 2. Backend Hosting Settings (e.g., Render / Railway)
- **Root Directory:** `backend`
- **Build Command:** `pip install -r requirements.txt && alembic upgrade head`
- **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Health Check Path:** `/api/health`

`backend/app/config.py` automatically normalizes `postgres://` and `postgresql://` connection strings from managed PostgreSQL providers to `postgresql+psycopg://` for SQLAlchemy 2.0 and Alembic.

---

## 3. Migrating Data from Local SQLite to Production PostgreSQL
To preserve all **513 colleges** (238 with live-verified official websites), **13 curated courses**, and existing records when moving from local SQLite (`backend/data/careerai.db`) to PostgreSQL:

1. Provision your managed PostgreSQL instance and export `POSTGRES_URL` locally.
2. Run Alembic schema migrations against PostgreSQL:
   ```powershell
   $env:DATABASE_URL="postgresql+psycopg://user:password@host:5432/careerai"
   backend\.venv\Scripts\python.exe -m alembic upgrade head
   ```
3. Run the migration utility (only into empty PostgreSQL tables; preserves IDs and updates serial sequences):
   ```powershell
   backend\.venv\Scripts\python.exe backend\scripts\migrate_sqlite_to_postgres.py --postgres-url $env:DATABASE_URL
   ```
   *(If starting fresh without migrating local demo rows, `seed_database()` automatically seeds all `513` colleges, `13` courses, and creates the initial admin user from `ADMIN_BOOTSTRAP_EMAIL` + `ADMIN_BOOTSTRAP_PASSWORD` when `ENVIRONMENT=production`.)*

---

## 4. Production Security & Backup Operations
- Startup (`Settings.validate_production_safety()`) refuses to boot in `ENVIRONMENT=production` unless:
  - `JWT_SECRET` is a strong random secret (`>= 32` characters, non-default)
  - `ALLOW_DEMO_MODE=false`
  - `CORS_ORIGINS` lists explicit HTTPS frontend domains (no `*`)
- Swagger `/docs`, `/redoc`, `/api/auth/demo`, and unverified `/api/auth/forgot-password` are automatically disabled when `ENVIRONMENT=production`.
- Use managed PostgreSQL automated snapshots (PITR/`pg_dump`) for database backups in production; for persistent SQLite mounts, run `python scripts/backup_db.py backup --keep 14` with `BACKUP_DIR` mounted outside `backend/`.
