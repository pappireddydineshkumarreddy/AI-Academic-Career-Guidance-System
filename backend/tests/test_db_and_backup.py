from pathlib import Path
from sqlalchemy import text
from app.database import SessionLocal
from app.models import College, SavedGuidance, StudentProfile, User
from app.security import hash_password
from scripts.backup_db import create_backup, restore_backup


def test_sqlite_foreign_keys_enabled_and_cascade(client):
    db = SessionLocal()
    try:
        fk = db.execute(text("PRAGMA foreign_keys;")).fetchone()
        assert fk is not None and fk[0] == 1

        # Create temp user + profile, then delete user -> profile cascades
        u = User(name="Cascade Test", username="cascadetst", email="cascade@test.edu", password_hash=hash_password("pass1234"), role="student")
        db.add(u)
        db.flush()
        db.add(StudentProfile(user_id=u.id))
        db.commit()
        uid = u.id

        db.delete(u)
        db.commit()
        assert db.query(StudentProfile).filter(StudentProfile.user_id == uid).first() is None
    finally:
        db.close()


def test_no_duplicate_college_seeding_and_unique_saved_constraint(client):
    from app.seed import seed_database

    db = SessionLocal()
    try:
        before = db.query(College).count()
        seed_database(db)
        after = db.query(College).count()
        assert before == 513 and after == 513

        demo = db.query(User).filter(User.email == "demo@student.edu").first()
        assert demo is not None
        s1 = SavedGuidance(user_id=demo.id, item_type="career", item_id="ai-ml-engineer", notes="test")
        db.add(s1)
        db.commit()

        # Duplicate saved item violates unique constraint
        s2 = SavedGuidance(user_id=demo.id, item_type="career", item_id="ai-ml-engineer", notes="dup")
        db.add(s2)
        try:
            db.commit()
            assert False, "Expected IntegrityError on duplicate saved_guidance"
        except Exception:
            db.rollback()
        finally:
            db.query(SavedGuidance).filter(SavedGuidance.user_id == demo.id, SavedGuidance.item_id == "ai-ml-engineer").delete()
            db.commit()
    finally:
        db.close()


def test_sqlite_hot_backup_and_restore(client, tmp_path):
    backup_file = create_backup(backup_dir=tmp_path, keep=2)
    assert backup_file.exists()
    b2 = create_backup(backup_dir=tmp_path, keep=2)
    b3 = create_backup(backup_dir=tmp_path, keep=2)
    assert b2.exists() and b3.exists()
    assert len(list(tmp_path.glob("careerai_backup_*.db"))) == 2
    restored = restore_backup(b3, target_path=tmp_path / "restored.db")
    assert Path(restored).exists()
