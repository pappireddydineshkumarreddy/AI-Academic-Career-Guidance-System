# Database & Backup Guide — CareerAI

## Schema Overview (11 Application Tables + `alembic_version`)
1. `users` — Account credentials (PBKDF2-SHA256 `120,000` iterations + random salt), role (`student` | `admin`), active flag
2. `student_profiles` — Academic marks (10th/12th & subject scores), stream, JSON skills/interests/optional certificates, budget
3. `colleges` — 513 Indian colleges (`slug` unique, `institution_type`, `state`, NIRF/NAAC metadata, fee/CTC ranges, verification status, source attribution)
4. `courses` — Curated learning courses mapped to domains & career slugs
5. `prediction_records` — Persisted Random Forest top-3 recommendations, readiness score, model version, and explanation text
6. `roadmaps` & `roadmap_stages` — Personalized 7-stage career milestone trackers with `ondelete="CASCADE"`
7. `saved_guidance` — User bookmarks with composite unique constraint `uq_user_saved_item (user_id, item_type, item_id)`
8. `chat_messages` — Persistent student/counselor dialogue history with provider attribution
9. `support_tickets` — Queries/complaints with status (`open`, `in_progress`, `resolved`), `admin_reply`, and responder attribution
10. `audit_logs` — Security & administrative audit trail (`LOGIN_FAILED`, `ADMIN_RESET_BLOCKED`, admin mutations, etc.)

## SQLite Integrity & WAL Mode
`backend/app/database.py` registers a SQLAlchemy `connect` listener on SQLite engines:
- `PRAGMA foreign_keys=ON;` (enforced per connection; cascade deletes verified)
- `PRAGMA journal_mode=WAL;` (concurrent read/write safety)

## Alembic Migrations
Migrations live in `backend/alembic/versions/`:
- `0001_initial_schema.py` — Creates all 11 core application tables
- `0002_constraints_and_indexes.py` — Synchronizes `uq_user_saved_item` and lookup indexes across `users`, `colleges`, `prediction_records`, `saved_guidance`, `chat_messages`, and `audit_logs`
- `0003_college_urls_and_audit_fields.py` — Adds `website_url`, `admissions_url`, `contact_info`, and `verified_at` to `colleges`

Run migrations:
```powershell
cd backend
.\.venv\Scripts\python.exe -m alembic upgrade head
```

## Hot Backup, Rotation & Recovery (`backend/scripts/backup_db.py`)
- Uses Python `sqlite3.Connection.backup()` with `contextlib.closing(...)` and verifies every snapshot immediately with `PRAGMA integrity_check;`.
- **External storage location:** Defaults to `BACKUP_DIR` when configured, or `<repo>/backups/` (outside `backend/`).
- **Backup rotation:** Retains the newest `keep` snapshots (default `10`, configurable via `--keep N`).

Examples:
```powershell
# Create verified hot backup outside backend/ keeping last 10 snapshots
backend\.venv\Scripts\python.exe backend\scripts\backup_db.py backup --keep 10

# Restore from a verified snapshot
backend\.venv\Scripts\python.exe backend\scripts\backup_db.py restore path\to\careerai_backup_YYYYMMDD_HHMMSS.db
```
For PostgreSQL deployments (`DATABASE_URL=postgresql+psycopg://...`), schedule `pg_dump` / `pg_restore` against the managed database instance.
