"""
Migrate existing SQLite data (all 25 CareerAI tables: all 513 colleges, courses, users,
predictions, roadmaps, saved guidance, chats, tickets, audit logs, entrance exams,
scholarships, application tracker items, evaluations, projects, internships, resumes,
mock interviews, reminder preferences, deadline notifications, and auth/rate-limit tables)
into PostgreSQL (or verify into an isolated target DB) without losing IDs or relationships.

Prerequisites:
  1. Target PostgreSQL database must exist and have Alembic migrations applied:
     DATABASE_URL=<postgres_url> alembic upgrade head
  2. Run:
     python scripts/migrate_sqlite_to_postgres.py --postgres-url "postgresql+psycopg://..." --verify
"""
import argparse
import sys
from pathlib import Path
from sqlalchemy import create_engine, inspect, text

BACKEND_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_ROOT))

from app.database import Base  # noqa: E402
import app.models  # noqa: F401, E402

TABLE_ORDER = [
    # Phase 1-11 core tables (parent before child)
    "users",
    "student_profiles",
    "colleges",
    "courses",
    "prediction_records",
    "roadmaps",
    "roadmap_stages",
    "saved_guidance",
    "chat_messages",
    "support_tickets",
    "audit_logs",
    # Phase 12-15 ecosystem tables (parent before child)
    "entrance_exams",
    "scholarships",
    "application_tracker_items",
    "student_evaluation_feedback",
    "projects",
    "student_project_progress",
    "internships",
    "student_internship_tracker",
    "student_resumes",
    "mock_interview_sessions",
    "reminder_preferences",
    "deadline_notifications",
    # Phase 18 multi-worker auth revocation & rate limiting
    "revoked_tokens",
    "rate_limit_buckets",
]


def get_migration_table_order() -> list[str]:
    """Return FK-safe migration order verified against all SQLAlchemy ORM tables."""
    metadata_tables = [t.name for t in Base.metadata.sorted_tables]
    known = set(metadata_tables)
    ordered = [t for t in TABLE_ORDER if t in known]
    missing = [t for t in metadata_tables if t not in ordered]
    if missing:
        raise RuntimeError(f"TABLE_ORDER is missing ORM tables: {missing}")
    return ordered


def normalize_target_url(url: str) -> str:
    if url.startswith("postgres://"):
        return url.replace("postgres://", "postgresql+psycopg://", 1)
    if url.startswith("postgresql://"):
        return url.replace("postgresql://", "postgresql+psycopg://", 1)
    return url


normalize_pg_url = normalize_target_url


def verify_migration_parity(src_engine, dst_engine, table_order: list[str]) -> dict[str, dict[str, int]]:
    """Verify source and target row counts match across all migrated tables and college IDs 1..513."""
    report: dict[str, dict[str, int]] = {}
    with src_engine.connect() as src, dst_engine.connect() as dst:
        for tbl_name in table_order:
            src_cnt = int(src.execute(text(f"SELECT COUNT(*) FROM {tbl_name}")).scalar_one())
            dst_cnt = int(dst.execute(text(f"SELECT COUNT(*) FROM {tbl_name}")).scalar_one())
            if src_cnt != dst_cnt:
                raise RuntimeError(f"Row-count mismatch in '{tbl_name}': source={src_cnt}, target={dst_cnt}")
            report[tbl_name] = {"source": src_cnt, "target": dst_cnt}

        if "colleges" in table_order:
            row = dst.execute(text("SELECT COUNT(*), MIN(id), MAX(id) FROM colleges")).fetchone()
            src_row = src.execute(text("SELECT COUNT(*), MIN(id), MAX(id) FROM colleges")).fetchone()
            if src_row and int(src_row[0]) == 513 and row != (513, 1, 513):
                raise RuntimeError(f"College ID preservation check failed in target: {row}")
    return report


def migrate(sqlite_path: Path, target_url: str, verify: bool = True) -> dict[str, int]:
    if not sqlite_path.exists():
        raise FileNotFoundError(f"SQLite source file not found: {sqlite_path}")

    table_order = get_migration_table_order()
    src_engine = create_engine(f"sqlite:///{sqlite_path.as_posix()}", future=True)
    dst_engine = create_engine(normalize_target_url(target_url), future=True)
    is_postgres = dst_engine.dialect.name == "postgresql"

    counts: dict[str, int] = {}
    with src_engine.connect() as src, dst_engine.begin() as dst:
        dst_inspector = inspect(dst_engine)
        existing_tables = set(dst_inspector.get_table_names())
        for tbl_name in table_order:
            if tbl_name not in existing_tables:
                raise RuntimeError(f"Target database missing table '{tbl_name}'. Run 'alembic upgrade head' first.")

        for tbl_name in table_order:
            table = Base.metadata.tables[tbl_name]
            rows = [dict(r._mapping) for r in src.execute(table.select()).fetchall()]
            existing_count = int(dst.execute(text(f"SELECT COUNT(*) FROM {tbl_name}")).scalar_one())
            if existing_count > 0:
                counts[tbl_name] = 0
                continue
            if rows:
                dst.execute(table.insert(), rows)
                if is_postgres and "id" in table.c:
                    dst.execute(
                        text(
                            f"SELECT setval(pg_get_serial_sequence('{tbl_name}', 'id'), COALESCE((SELECT MAX(id) FROM {tbl_name}), 1));"
                        )
                    )
            counts[tbl_name] = len(rows)

    if verify:
        verify_migration_parity(src_engine, dst_engine, table_order)

    src_engine.dispose()
    dst_engine.dispose()
    return counts


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Migrate CareerAI SQLite DB to PostgreSQL")
    parser.add_argument(
        "--sqlite-path",
        type=Path,
        default=BACKEND_ROOT / "data" / "careerai.db",
        help="Path to local SQLite DB",
    )
    parser.add_argument("--postgres-url", required=True, help="Target PostgreSQL SQLAlchemy URL")
    parser.add_argument("--no-verify", action="store_true", help="Skip post-migration parity checks")
    args = parser.parse_args()
    copied = migrate(args.sqlite_path, args.postgres_url, verify=not args.no_verify)
    for tbl, cnt in copied.items():
        print(f"{tbl}: {cnt} rows migrated")
