"""Phase 15 Stage C: Add nullable data-trust detail columns to colleges and entrance_exams

Revision ID: 0012_phase15_data_trust_fields
Revises: 0011_phase14_nullable_deadlines
Create Date: 2026-11-30 17:38:00
"""
from alembic import op
import sqlalchemy as sa


revision = "0012_phase15_data_trust_fields"
down_revision = "0011_phase14_nullable_deadlines"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    tables = set(inspector.get_table_names())

    if "colleges" in tables:
        col_names = {c["name"] for c in inspector.get_columns("colleges")}
        if "ranking_year" not in col_names:
            op.add_column("colleges", sa.Column("ranking_year", sa.Integer(), nullable=True))
        if "hostel_info" not in col_names:
            op.add_column("colleges", sa.Column("hostel_info", sa.Text(), nullable=True))
        if "scholarship_notes" not in col_names:
            op.add_column("colleges", sa.Column("scholarship_notes", sa.Text(), nullable=True))
        if "campus_facilities" not in col_names:
            op.add_column("colleges", sa.Column("campus_facilities", sa.Text(), nullable=True))

    if "entrance_exams" in tables:
        exam_cols = {c["name"] for c in inspector.get_columns("entrance_exams")}
        if "application_procedure" not in exam_cols:
            op.add_column("entrance_exams", sa.Column("application_procedure", sa.Text(), nullable=True))
        if "required_documents_json" not in exam_cols:
            op.add_column("entrance_exams", sa.Column("required_documents_json", sa.Text(), nullable=True))


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    tables = set(inspector.get_table_names())

    if "entrance_exams" in tables:
        exam_cols = {c["name"] for c in inspector.get_columns("entrance_exams")}
        if "required_documents_json" in exam_cols:
            op.drop_column("entrance_exams", "required_documents_json")
        if "application_procedure" in exam_cols:
            op.drop_column("entrance_exams", "application_procedure")

    if "colleges" in tables:
        col_names = {c["name"] for c in inspector.get_columns("colleges")}
        if "campus_facilities" in col_names:
            op.drop_column("colleges", "campus_facilities")
        if "scholarship_notes" in col_names:
            op.drop_column("colleges", "scholarship_notes")
        if "hostel_info" in col_names:
            op.drop_column("colleges", "hostel_info")
        if "ranking_year" in col_names:
            op.drop_column("colleges", "ranking_year")
