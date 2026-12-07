from contextlib import contextmanager
import os
from pathlib import Path
from sqlalchemy import create_engine, event, text
from sqlalchemy.orm import declarative_base, sessionmaker
from .config import get_settings

settings = get_settings()
DB_URL = settings.effective_database_url

if DB_URL.startswith("sqlite"):
    db_file = DB_URL.replace("sqlite:///", "")
    if db_file and db_file != ":memory:":
        Path(db_file).parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(
        DB_URL,
        connect_args={"check_same_thread": False, "timeout": 30},
        future=True,
    )

    @event.listens_for(engine, "connect")
    def _set_sqlite_pragmas(dbapi_connection, _connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON;")
        cursor.execute("PRAGMA journal_mode=WAL;")
        cursor.execute("PRAGMA busy_timeout=5000;")
        cursor.close()
else:
    engine = create_engine(DB_URL, pool_pre_ping=True, future=True)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, future=True)
Base = declarative_base()


@contextmanager
def cross_process_init_lock():
    """Serialize multi-worker schema/seed initialization across processes."""
    if engine.dialect.name == "postgresql":
        conn = engine.connect()
        try:
            conn.execute(text("SELECT pg_advisory_lock(8842101)"))
            yield
        finally:
            try:
                conn.execute(text("SELECT pg_advisory_unlock(8842101)"))
            finally:
                conn.close()
        return

    lock_dir = Path(settings.effective_database_url.replace("sqlite:///", "")).parent if DB_URL.startswith("sqlite") and ":memory:" not in DB_URL else Path(__file__).resolve().parents[1] / "data"
    lock_dir.mkdir(parents=True, exist_ok=True)
    lock_path = lock_dir / ".db_init.lock"
    with open(lock_path, "a+b") as fh:
        if os.name == "nt":
            import msvcrt

            fh.seek(0)
            if lock_path.stat().st_size == 0:
                fh.write(b"\0")
                fh.flush()
            fh.seek(0)
            msvcrt.locking(fh.fileno(), msvcrt.LK_LOCK, 1)
            try:
                yield
            finally:
                fh.seek(0)
                msvcrt.locking(fh.fileno(), msvcrt.LK_UNLCK, 1)
        else:
            import fcntl

            fcntl.flock(fh.fileno(), fcntl.LOCK_EX)
            try:
                yield
            finally:
                fcntl.flock(fh.fileno(), fcntl.LOCK_UN)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
