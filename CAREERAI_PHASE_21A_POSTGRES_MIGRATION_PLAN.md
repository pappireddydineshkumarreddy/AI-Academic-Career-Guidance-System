# CareerAI Phase 21A — Render PostgreSQL Migration Plan

**Date:** 2026-11-30  
**Status:** **PREPARED** (No migration executed; primary SQLite DB untouched).

---

## 1. PostgreSQL Compatibility & Pooling Verification

| Check | Status | Details |
|---|---|---|
| Driver included (`psycopg[binary]==3.2.4`) | **VERIFIED** | Present in [`backend/requirements.txt`](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/backend/requirements.txt) line 13. |
| SQLAlchemy URL normalization | **VERIFIED** | `Settings.effective_database_url` (`config.py` lines 72–78) and `normalize_target_url()` (`migrate_sqlite_to_postgres.py` lines 68–73) rewrite `postgres://` and `postgresql://` (Render's default format) to `postgresql+psycopg://`. |
| Connection pooling | **VERIFIED** (config) / **NOT VERIFIED** (live Render PG) | `database.py` line 29 uses `create_engine(DB_URL, pool_pre_ping=True, future=True)` for non-SQLite URLs. |
| Same-region & Internal URL | **PREPARED** | `render.yaml` places `careerai-staging-db` in the same blueprint and wires `fromDatabase.property: connectionString` (Internal Database URL). |
| JWT revocation & rate-limiting tables | **VERIFIED** | `revoked_tokens` and `rate_limit_buckets` are included in Alembic `0013_phase18_security_hardening` and `TABLE_ORDER` (25 tables). |
| Live PostgreSQL execution | **BLOCKED** | No PostgreSQL instance available locally; must be run against Render PostgreSQL after service provisioning. |

---

## 2. Exact Safe Migration Order (Execute Only After Approval)

1. **Provision Render PostgreSQL (`careerai-staging-db`)** in the **same region** as `careerai-api-staging`. Keep the database completely empty.
2. **Create Alembic Schema (`alembic upgrade head`)**:
   - Run via Render one-off shell / prestart using `DATABASE_URL` = Render **Internal Database URL** (or External URL with `?sslmode=require` if running from a trusted admin workstation):
   ```bash
   DATABASE_URL="<RENDER_POSTGRES_URL>" python -m alembic -c backend/alembic.ini upgrade head
   ```
   - This creates all **25 ORM tables**, foreign keys, and indexes at `0013_phase18_security_hardening`.
3. **Copy Existing Data (If Approved for Staging)**:
   - First take a read-only hot backup of local SQLite (`python backend/scripts/backup_db.py backup`).
   - Run the 25-table FK-safe migration script (`TABLE_ORDER` copies parent tables before child tables and resets PostgreSQL `SERIAL` sequences via `pg_get_serial_sequence`):
   ```bash
   python backend/scripts/migrate_sqlite_to_postgres.py \
     --sqlite-path backend/data/careerai.db \
     --postgres-url "<RENDER_POSTGRES_URL>"
   ```
   - Note: `verify_migration_parity()` runs automatically (unless `--no-verify` is passed) and asserts exact row-count parity across all 25 tables plus `colleges` = `(513, 1, 513)`.
4. **Verify All 25 Tables, Foreign Keys, Indexes & Row Counts**:
   ```bash
   DATABASE_URL="<RENDER_POSTGRES_URL>" python backend/scripts/verify_postgres_staging.py
   ```
   - Confirms `25/25` ORM tables, Alembic head `0013_phase18_security_hardening`, `513` colleges (`1–513`), admin user present, and `revoked_tokens` indexes present.
