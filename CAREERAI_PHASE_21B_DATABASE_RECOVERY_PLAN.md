# CareerAI Phase 21B — Database Recovery & Backup Plan

**Date:** 2026-11-30  
**Status:** **PREPARED** (documented & locally verified for SQLite; **NOT VERIFIED** on live Render PostgreSQL).

---

## 1. Pre-Migration Protection

- **Primary SQLite DB (`backend/data/careerai.db`):** Never used as a staging runtime target. Always take a hot backup before any read-only export:
  ```bash
  python backend/scripts/backup_db.py backup
  python backend/scripts/backup_db.py verify <backup_file>
  ```
- **Pre-Phase 21B Verified Backups:**
  - `backups/careerai_backup_20261130_132408_482713.db` (SHA-256 sidecar verified).

---

## 2. Staging PostgreSQL Backup & Restore Procedure

### 2.1 Logical Backup (`pg_dump`)
```bash
pg_dump --format=custom --no-owner --no-acl "<EXTERNAL_OR_INTERNAL_POSTGRES_URL>" \
  -f careerai_staging_$(date +%Y%m%d_%H%M%S).dump
sha256sum careerai_staging_*.dump > careerai_staging.sha256
```

### 2.2 Integrity Verification & Restore (`pg_restore`)
```bash
sha256sum -c careerai_staging.sha256
pg_restore --clean --if-exists --no-owner --no-acl -d "<DISPOSABLE_POSTGRES_URL>" careerai_staging_*.dump
DATABASE_URL="<DISPOSABLE_POSTGRES_URL>" python backend/scripts/verify_postgres_staging.py
```

---

## 3. Rollback Plan on Migration Failure

1. **Atomic Transaction Rollback:** `migrate_sqlite_to_postgres.py` wraps all 25 table inserts in `dst_engine.begin()`. Any error rolls back all partial writes automatically.
2. **Manual Clean Reset (Disposable Staging Only):** If an operator needs to reset a failed staging PostgreSQL database before retrying:
   - Drop/recreate the disposable staging database (or downgrade Alembic), re-run `alembic upgrade head`, and re-verify with `verify_postgres_staging.py`.
3. **Render Managed Snapshots:** Use Render PostgreSQL automated/manual backups on paid plans, or scheduled `pg_dump` with SHA-256 verification on free-tier staging.
