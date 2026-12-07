"""Phase 14: Add nullable ISO deadline columns to entrance_exams and scholarships

Revision ID: 0011_phase14_nullable_deadlines
Revises: 0010_phase13_deadline_reminders
Create Date: 2026-11-29 22:20:00
"""
from alembic import op
import sqlalchemy as sa


revision = "0011_phase14_nullable_deadlines"
down_revision = "0010_phase13_deadline_reminders"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    tables = set(inspector.get_table_names())

    if "entrance_exams" in tables:
        exam_cols = {c["name"] for c in inspector.get_columns("entrance_exams")}
        if "application_deadline_iso" not in exam_cols:
            op.add_column("entrance_exams", sa.Column("application_deadline_iso", sa.String(length=20), nullable=True))
        if "exam_date_iso" not in exam_cols:
            op.add_column("entrance_exams", sa.Column("exam_date_iso", sa.String(length=20), nullable=True))

    if "scholarships" in tables:
        sch_cols = {c["name"] for c in inspector.get_columns("scholarships")}
        if "deadline_iso" not in sch_cols:
            op.add_column("scholarships", sa.Column("deadline_iso", sa.String(length=20), nullable=True))


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    tables = set(inspector.get_table_names())

    if "scholarships" in tables:
        sch_cols = {c["name"] for c in inspector.get_columns("scholarships")}
        if "deadline_iso" in sch_cols:
            op.drop_column("scholarships", "deadline_iso")

    if "entrance_exams" in tables:
        exam_cols = {c["name"] for c in inspector.get_columns("entrance_exams")}
        if "exam_date_iso" in exam_cols:
            op.drop_column("entrance_exams", "exam_date_iso")
        if "application_deadline_iso" in exam_cols:
            op.drop_column("entrance_exams", "application_deadline_iso")
