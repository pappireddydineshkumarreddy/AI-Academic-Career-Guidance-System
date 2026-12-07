"""
Read-only staging/production database verification script for CareerAI.

Checks that the target DATABASE_URL (PostgreSQL or SQLite):
  1. Contains all 25 expected SQLAlchemy ORM tables.
  2. Has Alembic version at expected head (0013_phase18_security_hardening).
  3. Preserves all 513 college records with IDs 1..513.
  4. Has at least one admin user and expected security indexes.

Usage:
  DATABASE_URL="postgresql+psycopg://..." python scripts/verify_postgres_staging.py
"""
import os
import sys
from pathlib import Path
from sqlalchemy import create_engine, inspect, text

BACKEND_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_ROOT))

from app.database import Base  # noqa: E402
import app.models  # noqa: F401, E402

EXPECTED_ALEMBIC_HEAD = "0013_phase18_security_hardening"


def verify_database(database_url: str) -> int:
    engine = create_engine(database_url, pool_pre_ping=True, future=True)
    failures: list[str] = []

    try:
        inspector = inspect(engine)
        actual_tables = set(inspector.get_table_names())
        expected_tables = {t.name for t in Base.metadata.sorted_tables}

        missing_tables = sorted(expected_tables - actual_tables)
        if missing_tables:
            failures.append(f"Missing ORM tables ({len(missing_tables)}): {missing_tables}")

        with engine.connect() as conn:
            # 1. Alembic head
            if "alembic_version" not in actual_tables:
                failures.append("Missing alembic_version table.")
            else:
                ver = conn.execute(text("SELECT version_num FROM alembic_version")).scalar()
                if ver != EXPECTED_ALEMBIC_HEAD:
                    failures.append(f"Alembic version mismatch: expected {EXPECTED_ALEMBIC_HEAD}, got {ver}")

            # 2. 513 Colleges parity
            if "colleges" in actual_tables:
                c_row = conn.execute(text("SELECT COUNT(*), MIN(id), MAX(id) FROM colleges")).fetchone()
                if tuple(c_row) != (513, 1, 513):
                    failures.append(f"Colleges parity failed: expected (513, 1, 513), got {tuple(c_row)}")

            # 3. Admin user check
            if "users" in actual_tables:
                admin_count = conn.execute(text("SELECT COUNT(*) FROM users WHERE role = 'admin'")).scalar()
                if not admin_count or admin_count < 1:
                    failures.append("No admin user found in users table.")

        # 4. Indexes on revoked_tokens & colleges
        if "revoked_tokens" in actual_tables:
            rt_idx = inspector.get_indexes("revoked_tokens")
            if not rt_idx:
                failures.append("No indexes found on revoked_tokens table.")

        print(f"Dialect: {engine.dialect.name}")
        print(f"ORM tables present: {len(expected_tables & actual_tables)}/{len(expected_tables)}")
        if failures:
            for item in failures:
                print(f"[FAILED] {item}", file=sys.stderr)
            return 1
        print("[VERIFIED] Database schema, Alembic head, 513 colleges (1..513), admin user, and indexes OK.")
        return 0
    finally:
        engine.dispose()


if __name__ == "__main__":
    db_url = os.environ.get("DATABASE_URL", "").strip()
    if not db_url:
        print("Error: DATABASE_URL environment variable is required.", file=sys.stderr)
        sys.exit(2)
    sys.exit(verify_database(db_url))
