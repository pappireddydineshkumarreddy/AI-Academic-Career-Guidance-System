"""Phase 13 Module 1: Course comparison structured metadata

Revision ID: 0007_phase13_course_comparison
Revises: 0006_phase12_course_exam
Create Date: 2026-11-29 21:40:00
"""
from alembic import op
import sqlalchemy as sa


revision = "0007_phase13_course_comparison"
down_revision = "0006_phase12_course_exam"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    course_cols = {c["name"] for c in inspector.get_columns("courses")}

    with op.batch_alter_table("courses", schema=None) as batch_op:
        if "subjects_json" not in course_cols:
            batch_op.add_column(sa.Column("subjects_json", sa.Text(), nullable=False, server_default="[]"))
        if "eligibility_summary" not in course_cols:
            batch_op.add_column(
                sa.Column(
                    "eligibility_summary",
                    sa.String(length=260),
                    nullable=False,
                    server_default="Unverified — check provider portal",
                )
            )
        if "min_marks_pct" not in course_cols:
            batch_op.add_column(sa.Column("min_marks_pct", sa.Float(), nullable=False, server_default="0.0"))
        if "entrance_exams_json" not in course_cols:
            batch_op.add_column(sa.Column("entrance_exams_json", sa.Text(), nullable=False, server_default="[]"))
        if "fee_info" not in course_cols:
            batch_op.add_column(
                sa.Column(
                    "fee_info",
                    sa.String(length=160),
                    nullable=False,
                    server_default="Unverified — verify fee on provider portal",
                )
            )
        if "career_outcomes_json" not in course_cols:
            batch_op.add_column(sa.Column("career_outcomes_json", sa.Text(), nullable=False, server_default="[]"))
        if "higher_study_options_json" not in course_cols:
            batch_op.add_column(sa.Column("higher_study_options_json", sa.Text(), nullable=False, server_default="[]"))


def downgrade() -> None:
    with op.batch_alter_table("courses", schema=None) as batch_op:
        batch_op.drop_column("higher_study_options_json")
        batch_op.drop_column("career_outcomes_json")
        batch_op.drop_column("fee_info")
        batch_op.drop_column("entrance_exams_json")
        batch_op.drop_column("min_marks_pct")
        batch_op.drop_column("eligibility_summary")
        batch_op.drop_column("subjects_json")
