"""Add course verification transparency columns and exam stage_level column.

Revision ID: 0006_phase12_course_exam
Revises: 0005_widen_deadline_date
Create Date: 2026-11-29 19:05:00
"""
from alembic import op
import sqlalchemy as sa

revision = "0006_phase12_course_exam"
down_revision = "0005_widen_deadline_date"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)

    course_cols = {c["name"] for c in inspector.get_columns("courses")}
    with op.batch_alter_table("courses") as batch_op:
        if "verification_status" not in course_cols:
            batch_op.add_column(sa.Column("verification_status", sa.String(length=40), nullable=False, server_default="unverified"))
        if "source_reference" not in course_cols:
            batch_op.add_column(sa.Column("source_reference", sa.String(length=220), nullable=False, server_default=""))
        if "verified_at" not in course_cols:
            batch_op.add_column(sa.Column("verified_at", sa.String(length=40), nullable=False, server_default=""))

    exam_cols = {c["name"] for c in inspector.get_columns("entrance_exams")}
    with op.batch_alter_table("entrance_exams") as batch_op:
        if "stage_level" not in exam_cols:
            batch_op.add_column(sa.Column("stage_level", sa.String(length=40), nullable=False, server_default="after_12th"))


def downgrade() -> None:
    with op.batch_alter_table("entrance_exams") as batch_op:
        batch_op.drop_column("stage_level")
    with op.batch_alter_table("courses") as batch_op:
        batch_op.drop_column("verified_at")
        batch_op.drop_column("source_reference")
        batch_op.drop_column("verification_status")
