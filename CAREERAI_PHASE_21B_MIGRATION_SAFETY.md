# CareerAI Phase 21B — Migration Execution Safety Review

**Date:** 2026-11-30  
**Scope:** Static code & safety inspection only (no migrations executed, primary SQLite DB untouched).

---

## 1. Inspected Source Files

- [`backend/scripts/migrate_sqlite_to_postgres.py`](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/backend/scripts/migrate_sqlite_to_postgres.py)
- [`backend/scripts/verify_postgres_staging.py`](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/backend/scripts/verify_postgres_staging.py)
- [`backend/alembic/env.py`](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/backend/alembic/env.py) & 13 migration files (`0001_initial_schema.py` through `0013_phase18_security_hardening.py`)
- [`backend/app/database.py`](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/backend/app/database.py) & [`backend/app/config.py`](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/backend/app/config.py)

---

## 2. Proposed Sequence Verification

**Proposed sequence:**
1. Create PostgreSQL schema with Alembic (`alembic upgrade head`).
2. Transfer approved data from SQLite (`migrate_sqlite_to_postgres.py`).
3. Verify PostgreSQL data (`verify_postgres_staging.py`).

**Verdict:** **VERIFIED** (with one critical ordering precondition): **Step 1 must run `alembic upgrade head` ONLY — do NOT run `prestart.py` / `seed_database()` before Step 2.** If `seed_database()` runs first, `colleges`, `courses`, `entrance_exams`, and `scholarships` will already have `COUNT(*) > 0`, causing `migrate_sqlite_to_postgres.py` to skip them.

---

## 3. Detailed Safety Checks

| Check | Status | Code Evidence |
|---|---|---|
| Expects tables to exist already | **VERIFIED** | `migrate_sqlite_to_postgres.py` lines 109–113 inspect `dst_engine` and raise `RuntimeError` if any of the 25 tables is missing (requires `alembic upgrade head` first). |
| Expects empty tables (`COUNT(*) == 0`) | **VERIFIED** | Lines 118–121 check `existing_count`; if `> 0`, that table is skipped (`continue`). |
| Preserves primary keys & PostgreSQL sequences | **VERIFIED** (code) / **NOT VERIFIED** (live PG) | Inserts explicit `id` values from source rows, then resets sequence via `SELECT setval(pg_get_serial_sequence('{tbl_name}', 'id'), COALESCE((SELECT MAX(id) FROM {tbl_name}), 1));` (lines 124–129). |
| Preserves foreign-key relationships | **VERIFIED** | `TABLE_ORDER` orders all 25 tables parent-before-child. |
| Duplicate insert prevention & rerun safety | **VERIFIED** | Skips any table with `existing_count > 0`; `verify_migration_parity()` fails loudly on any row-count mismatch. |
| Transaction rollback on failure | **VERIFIED** | All inserts and `setval` calls execute inside `with dst_engine.begin() as dst:`, rolling back atomically on any exception. |
| Password hashes preserved safely | **VERIFIED** | `users.password_hash` is copied verbatim as a string column without re-hashing or logging. |
| All 25 tables, indexes & constraints handled | **VERIFIED** | `alembic upgrade head` creates all 25 tables, FKs, unique constraints, and indexes; `get_migration_table_order()` asserts all `Base.metadata.sorted_tables` are in `TABLE_ORDER`. |
| Staging test-data PII rule | **PREPARED** | Phase 21B prohibits copying real student PII to staging; for staging without student PII, either omit Step 2 and let `prestart.py` seed only reference catalogs (513 colleges, courses, exams, scholarships) + bootstrap admin, or migrate only sanitized/non-PII reference data. |
