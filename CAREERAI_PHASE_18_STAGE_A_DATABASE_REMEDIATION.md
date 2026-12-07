# CareerAI Phase 18 — Stage A: Database Migration Remediation Report

**Date:** 2026-11-30  
**Finding:** DB-01 — PostgreSQL Migration Script Incomplete  
**Priority:** P1  
**Status:** ✅ REMEDIATED (SQLite-verified; PostgreSQL NOT VERIFIED — no local PostgreSQL)

---

## 1. Original Finding

The `migrate_sqlite_to_postgres.py` script covered only the original 11 core tables. The 12 Phase 12–15 tables and the 2 Phase 18 tables were missing, meaning any PostgreSQL migration would silently lose entrance exams, scholarships, application tracker items, evaluations, projects, internships, resumes, mock interviews, reminders, deadline notifications, revoked tokens, and rate limit buckets.

## 2. Root Cause

The script was written during Phase 11 and never updated as new ORM models were added in Phases 12–15 and Phase 18.

## 3. Files Modified

| File | Change |
|---|---|
| `backend/scripts/migrate_sqlite_to_postgres.py` | Complete rewrite |

## 4. Fix Implemented

### 4.1 TABLE_ORDER — 25 Tables in FK-safe Order

```python
TABLE_ORDER = [
    # Phase 1-11 core tables (parent before child)
    "users", "student_profiles", "colleges", "courses",
    "prediction_records", "roadmaps", "roadmap_stages",
    "saved_guidance", "chat_messages", "support_tickets", "audit_logs",
    # Phase 12-15 ecosystem tables
    "entrance_exams", "scholarships", "application_tracker_items",
    "student_evaluation_feedback", "projects", "student_project_progress",
    "internships", "student_internship_tracker", "student_resumes",
    "mock_interview_sessions", "reminder_preferences", "deadline_notifications",
    # Phase 18 auth/rate-limit tables
    "revoked_tokens", "rate_limit_buckets",
]
```

### 4.2 `get_migration_table_order()`

Validates `TABLE_ORDER` against `Base.metadata.sorted_tables` at runtime. Raises `RuntimeError` if any ORM table is missing from the migration list, preventing silent data loss on future schema additions.

### 4.3 `verify_migration_parity()`

After migration completes:
- Compares row counts for all 25 tables between source and target.
- Verifies `SELECT COUNT(*), MIN(id), MAX(id) FROM colleges` returns `(513, 1, 513)`.
- Raises on any mismatch.

### 4.4 CLI Flags

- `--verify` / `--no-verify` controls post-migration parity check (default: verify).
- `normalize_pg_url` backward-compatible alias preserved.

## 5. Test Executed

**Test:** `test_stage_a_migration_completeness_and_isolated_parity`

- Validates all 25 ORM tables are in `TABLE_ORDER`.
- Runs isolated SQLite-to-SQLite migration.
- Verifies 513 colleges with IDs 1–513 preserved in target.
- **Result:** ✅ PASSED

## 6. Alembic Migration

**Migration:** `0013_phase18_security_hardening`

- Adds `users.token_version` column (Integer, server_default="1").
- Creates `revoked_tokens` table with indexes.
- Creates `rate_limit_buckets` table.
- Upgrade/downgrade/re-upgrade cycle verified on isolated DB.
- **Result:** ✅ PASSED

## 7. Data Preservation Verification

| Check | Result |
|---|---|
| Colleges count | 513 ✅ |
| College ID range | 1–513 ✅ |
| Users preserved | dinesh(1), admin(2), dinesh123(3) ✅ |
| Alembic version | `0013_phase18_security_hardening` ✅ |
| `PRAGMA integrity_check` | ok ✅ |

## 8. Remaining Risks

| Risk | Severity | Mitigation |
|---|---|---|
| PostgreSQL live migration NOT VERIFIED | Medium | No local PostgreSQL. Must be tested in staging before production deployment. |
| Table name mapping (`projects` ↔ `ProjectOpportunity`, `internships` ↔ `InternshipOpportunity`) | Low | Verified via ORM metadata; `get_migration_table_order()` uses actual `__tablename__` values. |

## 9. Backup

Pre-remediation backup: `backups/careerai_backup_20261130_130248_207827.db`  
Post-remediation backup: `backups/careerai_backup_20261130_132408_482713.db`
