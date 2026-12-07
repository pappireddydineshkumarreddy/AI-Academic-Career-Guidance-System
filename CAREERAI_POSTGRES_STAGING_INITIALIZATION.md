# CareerAI PostgreSQL Staging Initialization Workflow

**Date:** 2026-11-30  
**Approach:** Clean PostgreSQL initialization (`alembic upgrade head` + `seed_database()`, **NOT** `migrate_sqlite_to_postgres.py`). Zero real student PII.

---

## 1. Safe Initialization Sequence

1. **Confirm Staging PostgreSQL is Empty:**
   - Render provisions `careerai-staging-db` empty on Blueprint creation. Never drop or overwrite a non-empty database automatically.
2. **Run Alembic Migrations + Seed + Bootstrap + RF Warmup (`prestart.py`):**
   - `backend/Dockerfile` executes `python scripts/prestart.py` before `uvicorn` starts.
   - `prestart.py` acquires `pg_advisory_lock(8842101)` so multiple workers cannot race, then runs:
     - `alembic upgrade head` (creates all 25 ORM tables, FKs, and indexes at `0013_phase18_security_hardening`)
     - `seed_database(db)` (populates 513 colleges IDs `1–513`, courses, entrance exams, scholarships, and staging admin if `len(ADMIN_BOOTSTRAP_PASSWORD) >= 12`)
     - `get_model_bundle()` (warms up `rf-v2.1`)
3. **Verify All 25 Tables, Indexes, Foreign Keys & 513 Colleges:**
   - Run in Render backend shell:
     ```bash
     python scripts/verify_postgres_staging.py
     ```
   - Expected output:
     ```text
     Dialect: postgresql
     ORM tables present: 25/25
     [VERIFIED] Database schema, Alembic head, 513 colleges (1..513), admin user, and indexes OK.
     ```

---

## 2. Classification

| Check | Status |
|---|---|
| `prestart.py` + `verify_postgres_staging.py` code & local SQLite parity | **PASS** (Local Verification) |
| Render PostgreSQL `careerai-staging-db` live initialization | **BLOCKED** (External Staging — awaiting Render deploy) |
