# CareerAI — Phase 18 Database & Recovery Audit

**Date:** 2026-11-30  
**Scope:** Database permissions, SQLAlchemy query safety, foreign-key enforcement, Alembic migration consistency, backup/restore integrity on isolated copy, and SQLite-to-PostgreSQL migration readiness.

---

## 1. Verified Database Controls

| Control Area | Verification Evidence |
|---|---|
| **SQLAlchemy Query Safety & ORM Isolation** | All application routers (`auth.py`, `student.py`, `catalog.py`, `admin.py`) construct queries exclusively via SQLAlchemy ORM (`db.query(...)`, `.filter(...)`) with bound parameters. |
| **Foreign Keys & WAL Mode (`database.py:19-24`)** | Every SQLite engine connection executes `PRAGMA foreign_keys=ON;` and `PRAGMA journal_mode=WAL;`. Verified cascade deletes pass (`tests/test_db_and_backup.py::test_sqlite_foreign_keys_enabled_and_cascade`). |
| **Alembic Migration History (`backend/alembic/versions/`)** | Linear revision chain `0001_initial_schema` through `0012_phase15_data_trust_fields` (`head` confirmed active on `backend/data/careerai.db`). Existing backups preserved: `careerai_pre_phase14_backup.db`, `careerai_pre_stage_c_backup.db`, `data/backups/careerai_backup_20261129_062926.db`. |
| **SQLite Hot Backup & Verified Restore (`scripts/backup_db.py`)** | Executed `create_backup` + `restore_backup` on isolated scratch DB copy (`phase18_iso.db` -> `phase18_restored.db`): confirmed `PRAGMA integrity_check == "ok"`, `513` colleges (`id 1..513`), and rotation support (`--keep 10`). |
| **Source Database Integrity Check** | `backend/data/careerai.db` confirmed untouched: `513` colleges (`1..513`), `1` admin, `2` students, `alembic_version = 0012_phase15_data_trust_fields`. |

---

## 2. Database & Recovery Findings (Classified `P0–P3`)

| ID | Severity | Status | Finding & Evidence | Remediation Recommendation |
|---|---|---|---|---|
| **DB-01** | **P1 (High)** | **Confirmed Script Gap (`scripts/migrate_sqlite_to_postgres.py:22-34`)** | **`migrate_sqlite_to_postgres.py` Omits 12 Phase 12–15 Tables:** `TABLE_ORDER` only migrates 11 early tables (`users` .. `audit_logs`) and is missing `entrance_exams`, `scholarships`, `application_tracker_items`, `student_evaluation_feedback`, `project_opportunities`, `student_project_progress`, `internship_opportunities`, `student_internship_tracker`, `student_resumes`, `mock_interview_sessions`, `reminder_preferences`, and `deadline_notifications`. Migrating a live database to PostgreSQL using this script would drop all Phase 12–15 student records & curated catalog tables! | Update `TABLE_ORDER` in `migrate_sqlite_to_postgres.py` to include all 23 tables in parent-before-child foreign-key order (and verify row-count parity post-migration). |
| **DB-02** | **P2 (Medium)** | **Confirmed Operational Risk (`database.py`, `Dockerfile`, `.env.example`)** | **Ephemeral Container Persistence & Single-Writer SQLite Risk:** `Dockerfile` & `.env.example` default to local `sqlite:///data/careerai.db` and `alembic upgrade head && uvicorn ...`. Deploying SQLite onto ephemeral container filesystems (Render/Railway/Fly without a persistent mounted volume) wipes student registrations on redeploy, and multi-worker SQLite risks write-lock contention. | Provision managed PostgreSQL (`psycopg[binary]` already installed) for multi-user production, or mount an encrypted persistent volume + restrict to 1 worker (`workers=1`) + schedule `backup_db.py` outside the app directory (`BACKUP_DIR`). |
| **DB-03** | **P2 (Medium)** | **Confirmed Concurrency Note (`main.py:16-24`)** | **Startup `create_all` & `seed_database` Race Condition Under Multi-Worker Launch:** `lifespan` calls `Base.metadata.create_all` and `seed_database(db)` without an advisory DB lock. Multiple Gunicorn/Uvicorn workers booting simultaneously on an empty DB could race initial seeding (`IntegrityError` on unique slugs/emails). Also relying on `create_all` alongside Alembic can mask missing migration columns on existing DBs. | Run `alembic upgrade head` + idempotent seeding strictly in a single pre-start/release command (`Procfile`/init job) rather than inside per-worker `lifespan`, or guard `seed_database` with a transaction lock. |
| **DB-04** | **P3 (Low)** | **Confirmed Minor (`database.py`, OS permissions)** | **Local File Permissions & Unencrypted Backups at Rest:** Standard SQLite files & `careerai_backup_*.db` store student emails, resume phones/summaries, and PBKDF2 password hashes unencrypted at the filesystem layer (OS ACLs only). Backup script has no automated cron/scheduler or off-site encrypted upload built in. | Enforce `0600` POSIX permissions / dedicated service account ACLs on host volumes, encrypt off-site backups, and rely on managed Postgres disk encryption in production. |
