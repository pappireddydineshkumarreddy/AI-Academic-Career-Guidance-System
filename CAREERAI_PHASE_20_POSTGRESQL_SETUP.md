# CareerAI Phase 20 — PostgreSQL Setup & Verification Guide

**Date:** 2026-11-30  
**Files:** [`backend/scripts/migrate_sqlite_to_postgres.py`](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/backend/scripts/migrate_sqlite_to_postgres.py), [`backend/scripts/verify_postgres_staging.py`](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/backend/scripts/verify_postgres_staging.py), [`backend/scripts/backup_db.py`](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/backend/scripts/backup_db.py)

---

## 1. Status Summary

| Item | Status | Notes |
|---|---|---|
| Driver dependency (`psycopg[binary]==3.2.4`) | **VERIFIED** (in `backend/requirements.txt`) / **NOT VERIFIED** (not installed in local `.venv`) | Installed automatically inside Docker build or via `pip install -r backend/requirements.txt`. |
| 25-table FK-safe `TABLE_ORDER` | **VERIFIED** | Validated against `Base.metadata.sorted_tables` and tested via isolated SQLite-to-SQLite parity migration. |
| Alembic head (`0013_phase18_security_hardening`) | **VERIFIED** | Includes `users.token_version`, `revoked_tokens`, `rate_limit_buckets`. |
| `verify_postgres_staging.py` | **PREPARED** & **VERIFIED** (on disposable SQLite copy) | Checks 25 tables, Alembic head, 513 colleges (`1–513`), admin user, and indexes. |
| Live PostgreSQL connection & migration | **BLOCKED / NOT VERIFIED** | No PostgreSQL server installed on local Windows host. |

---

## 2. PostgreSQL Staging Setup Procedure

### 2.1 Connection URI Format

```text
postgresql+psycopg://careerai:<STRONG_PASSWORD>@<POSTGRES_HOST>:5432/careerai?sslmode=require
```

### 2.2 Step-by-Step Migration & Verification Commands

1. **Back up the source SQLite database first (read-only hot backup with SHA-256):**
   ```bash
   python backend/scripts/backup_db.py backup
   ```
2. **Apply Alembic schema migrations to the empty disposable staging PostgreSQL database:**
   ```bash
   DATABASE_URL="postgresql+psycopg://careerai:<STRONG_PASSWORD>@<POSTGRES_HOST>:5432/careerai" \
     python -m alembic -c backend/alembic.ini upgrade head
   ```
3. **Migrate all 25 tables & verify row-count + 513-college parity:**
   ```bash
   python backend/scripts/migrate_sqlite_to_postgres.py \
     --sqlite-path backend/data/careerai.db \
     --postgres-url "postgresql+psycopg://careerai:<STRONG_PASSWORD>@<POSTGRES_HOST>:5432/careerai"
   ```
4. **Run the read-only verification script against PostgreSQL:**
   ```bash
   DATABASE_URL="postgresql+psycopg://careerai:<STRONG_PASSWORD>@<POSTGRES_HOST>:5432/careerai" \
     python backend/scripts/verify_postgres_staging.py
   ```

---

## 3. PostgreSQL Backup & Restoration Procedure

- **Logical backup (PostgreSQL):**
  ```bash
  pg_dump --format=custom --no-owner --no-acl -h <POSTGRES_HOST> -U careerai -d careerai -f careerai_staging_$(date +%Y%m%d_%H%M%S).dump
  sha256sum careerai_staging_*.dump > careerai_staging.sha256
  ```
- **Logical restore (into disposable staging DB):**
  ```bash
  sha256sum -c careerai_staging.sha256
  pg_restore --clean --if-exists --no-owner --no-acl -h <POSTGRES_HOST> -U careerai -d careerai careerai_staging_*.dump
  ```
- **SQLite backup/verify/restore (local/single-node):**
  ```bash
  python backend/scripts/backup_db.py backup
  python backend/scripts/backup_db.py verify <backup_file>
  python backend/scripts/backup_db.py restore <backup_file>
  ```
