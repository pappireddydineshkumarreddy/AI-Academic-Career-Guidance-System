"""
Pre-start database migration and idempotent seeding entrypoint for CareerAI.

Separates schema migrations (`alembic upgrade head`) and reference catalog seeding
from per-worker FastAPI startup so multiple Uvicorn/Gunicorn workers cannot race.
Uses cross-process locking (`pg_advisory_lock` on PostgreSQL / file lock locally).
"""
import logging
from pathlib import Path
import subprocess
import sys

BACKEND_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_ROOT))

from app.config import get_settings  # noqa: E402
from app.database import SessionLocal, cross_process_init_lock  # noqa: E402
from app.ml.random_forest import get_model_bundle  # noqa: E402
from app.seed import seed_database  # noqa: E402

logger = logging.getLogger("careerai.prestart")


def run_prestart() -> None:
    cfg = get_settings()
    cfg.validate_production_safety()

    with cross_process_init_lock():
        logger.info("Running Alembic migrations (upgrade head)...")
        subprocess.run([sys.executable, "-m", "alembic", "upgrade", "head"], cwd=BACKEND_ROOT, check=True)

        db = SessionLocal()
        try:
            seed_database(db)
        finally:
            db.close()

        get_model_bundle()
        logger.info("Pre-start migration, seeding, and ML model warmup complete.")


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    run_prestart()
