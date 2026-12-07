import gc
import os
import sys
from pathlib import Path
import pytest
from fastapi.testclient import TestClient

BACKEND_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_ROOT))

TEST_DB_PATH = BACKEND_ROOT / "data" / "pytest_suite.db"
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB_PATH.as_posix()}"

from app.database import engine  # noqa: E402
from app.main import app  # noqa: E402
from app.ml.random_forest import train_and_evaluate  # noqa: E402
from app.security import clear_rate_limits  # noqa: E402


def _cleanup_db_files():
    for suffix in ("", "-wal", "-shm"):
        p = Path(f"{TEST_DB_PATH}{suffix}")
        try:
            p.unlink(missing_ok=True)
        except PermissionError:
            pass  # Windows: file still locked by previous module's engine


@pytest.fixture(scope="module")
def client():
    _cleanup_db_files()
    train_and_evaluate(force=False)
    with TestClient(app) as c:
        yield c
    engine.dispose()
    gc.collect()
    _cleanup_db_files()


@pytest.fixture(autouse=True)
def reset_rate_limiter():
    clear_rate_limits()
    yield
    clear_rate_limits()

