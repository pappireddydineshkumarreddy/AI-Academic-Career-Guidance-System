"""
SQLite hot-backup, permission hardening, SHA-256 checksum verification, rotation
& verified restore utility for CareerAI.
Stores backups outside the primary backend application directory by default
(or in Settings.BACKUP_DIR when set).

Usage:
  python scripts/backup_db.py backup [--keep 10]
  python scripts/backup_db.py verify path/to/backup.db
  python scripts/backup_db.py restore path/to/backup.db
"""
import argparse
from contextlib import closing
import hashlib
import os
import sqlite3
import sys
from datetime import datetime, timezone
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_ROOT))

from app.config import get_settings  # noqa: E402


def _restrict_permissions(path: Path, is_dir: bool = False) -> None:
    """Apply restrictive 0700 (dir) / 0600 (file) permissions on POSIX systems."""
    if os.name == "nt":
        return
    try:
        os.chmod(path, 0o700 if is_dir else 0o600)
    except OSError:
        pass


def _compute_sha256(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def _checksum_sidecar(backup_file: Path) -> Path:
    return Path(f"{backup_file}.sha256")


def get_sqlite_path() -> Path:
    url = get_settings().DATABASE_URL
    if not url.startswith("sqlite:///"):
        raise RuntimeError("backup_db.py supports SQLite DATABASE_URL; use pg_dump/pg_restore for PostgreSQL.")
    return Path(url.replace("sqlite:///", ""))


def get_default_backup_dir() -> Path:
    configured = get_settings().BACKUP_DIR.strip()
    if configured:
        return Path(configured)
    return BACKEND_ROOT.parent / "backups"


def rotate_backups(backup_dir: Path, keep: int = 10) -> list[Path]:
    if keep < 1 or not backup_dir.exists():
        return []
    files = sorted(backup_dir.glob("careerai_backup_*.db"), key=lambda p: p.stat().st_mtime, reverse=True)
    removed: list[Path] = []
    for old in files[keep:]:
        old.unlink()
        sidecar = _checksum_sidecar(old)
        if sidecar.exists():
            sidecar.unlink()
        removed.append(old)
    return removed


def verify_backup_file(backup_file: Path) -> str:
    if not backup_file.exists():
        raise FileNotFoundError(f"Backup file not found: {backup_file}")
    sidecar = _checksum_sidecar(backup_file)
    actual_sha = _compute_sha256(backup_file)
    if sidecar.exists():
        expected_sha = sidecar.read_text(encoding="utf-8").strip().split()[0]
        if expected_sha != actual_sha:
            raise RuntimeError(f"Backup SHA-256 mismatch for {backup_file.name}")

    with closing(sqlite3.connect(backup_file)) as verify_conn:
        res = verify_conn.execute("PRAGMA integrity_check;").fetchone()
        if not res or res[0] != "ok":
            raise RuntimeError(f"Backup integrity check failed: {res}")
    return actual_sha


def create_backup(backup_dir: Path | None = None, keep: int = 10) -> Path:
    src_path = get_sqlite_path()
    if not src_path.exists():
        raise FileNotFoundError(f"Database file not found: {src_path}")
    out_dir = backup_dir or get_default_backup_dir()
    out_dir.mkdir(parents=True, exist_ok=True)
    _restrict_permissions(out_dir, is_dir=True)

    ts = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S_%f")
    dest_path = out_dir / f"careerai_backup_{ts}.db"

    with closing(sqlite3.connect(src_path)) as src_conn, closing(sqlite3.connect(dest_path)) as dst_conn:
        src_conn.backup(dst_conn)

    digest = verify_backup_file(dest_path)
    _restrict_permissions(dest_path, is_dir=False)

    sidecar = _checksum_sidecar(dest_path)
    sidecar.write_text(f"{digest}  {dest_path.name}\n", encoding="utf-8")
    _restrict_permissions(sidecar, is_dir=False)

    rotate_backups(out_dir, keep=keep)
    return dest_path


def restore_backup(backup_file: Path, target_path: Path | None = None) -> Path:
    verify_backup_file(backup_file)
    dest = target_path or get_sqlite_path()
    dest.parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(backup_file)) as src_conn, closing(sqlite3.connect(dest)) as dst_conn:
        src_conn.backup(dst_conn)
    _restrict_permissions(dest, is_dir=False)
    return dest


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="CareerAI SQLite backup, verify, and recovery tool")
    sub = parser.add_subparsers(dest="cmd", required=True)
    b = sub.add_parser("backup", help="Create an integrity- & SHA256-verified hot backup with rotation")
    b.add_argument("--keep", type=int, default=10, help="Number of recent backups to retain")
    v = sub.add_parser("verify", help="Verify SQLite integrity & SHA-256 checksum of a backup")
    v.add_argument("backup_file", type=Path)
    r = sub.add_parser("restore", help="Restore database from verified backup file")
    r.add_argument("backup_file", type=Path)

    args = parser.parse_args()
    if args.cmd == "backup":
        path = create_backup(keep=args.keep)
        print(f"Backup created, permission-hardened & verified: {path}")
    elif args.cmd == "verify":
        sha = verify_backup_file(args.backup_file)
        print(f"Backup integrity & SHA-256 OK ({sha[:12]}...): {args.backup_file}")
    elif args.cmd == "restore":
        dest = restore_backup(args.backup_file)
        print(f"Database restored & verified to: {dest}")
