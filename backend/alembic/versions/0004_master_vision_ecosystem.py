"""Add entrance_exams, scholarships, application_tracker_items, and student_evaluation_feedback tables.

Revision ID: 0004_master_vision_ecosystem
Revises: 0003_college_urls_audit
Create Date: 2026-11-29 17:50:00
"""
from alembic import op
import sqlalchemy as sa

revision = "0004_master_vision_ecosystem"
down_revision = "0003_college_urls_audit"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    tables = set(inspector.get_table_names())

    if "entrance_exams" not in tables:
        op.create_table(
            "entrance_exams",
            sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
            sa.Column("slug", sa.String(length=120), nullable=False),
            sa.Column("name", sa.String(length=200), nullable=False),
            sa.Column("short_name", sa.String(length=80), nullable=False),
            sa.Column("category", sa.String(length=60), nullable=False),
            sa.Column("conducting_body", sa.String(length=180), nullable=False),
            sa.Column("eligible_streams_json", sa.Text(), nullable=False, server_default="[]"),
            sa.Column("min_12th_pct", sa.Float(), nullable=False, server_default="50.0"),
            sa.Column("exam_mode", sa.String(length=120), nullable=False),
            sa.Column("exam_frequency", sa.String(length=120), nullable=False),
            sa.Column("typical_window", sa.String(length=180), nullable=False),
            sa.Column("syllabus_summary", sa.Text(), nullable=False, server_default=""),
            sa.Column("application_fee_info", sa.String(length=200), nullable=False, server_default=""),
            sa.Column("official_url", sa.String(length=300), nullable=False, server_default=""),
            sa.Column("registration_url", sa.String(length=300), nullable=False, server_default=""),
            sa.Column("verification_status", sa.String(length=40), nullable=False, server_default="verified"),
            sa.Column("source_reference", sa.String(length=220), nullable=False, server_default=""),
            sa.Column("verified_at", sa.String(length=40), nullable=False, server_default=""),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
            sa.UniqueConstraint("slug", name="uq_entrance_exams_slug"),
        )
        op.create_index("ix_entrance_exams_short_name", "entrance_exams", ["short_name"])
        op.create_index("ix_entrance_exams_category", "entrance_exams", ["category"])

    if "scholarships" not in tables:
        op.create_table(
            "scholarships",
            sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
            sa.Column("slug", sa.String(length=120), nullable=False),
            sa.Column("title", sa.String(length=240), nullable=False),
            sa.Column("provider", sa.String(length=180), nullable=False),
            sa.Column("category", sa.String(length=80), nullable=False),
            sa.Column("eligible_streams_json", sa.Text(), nullable=False, server_default="[]"),
            sa.Column("min_marks_pct", sa.Float(), nullable=False, server_default="50.0"),
            sa.Column("max_family_income_lpa", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("award_amount_display", sa.String(length=200), nullable=False),
            sa.Column("annual_benefit_lakh", sa.Float(), nullable=False, server_default="0.25"),
            sa.Column("renewal_criteria", sa.Text(), nullable=False, server_default=""),
            sa.Column("required_documents_json", sa.Text(), nullable=False, server_default="[]"),
            sa.Column("application_window", sa.String(length=200), nullable=False, server_default=""),
            sa.Column("official_url", sa.String(length=300), nullable=False, server_default=""),
            sa.Column("verification_status", sa.String(length=40), nullable=False, server_default="verified"),
            sa.Column("source_reference", sa.String(length=220), nullable=False, server_default=""),
            sa.Column("verified_at", sa.String(length=40), nullable=False, server_default=""),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
            sa.UniqueConstraint("slug", name="uq_scholarships_slug"),
        )
        op.create_index("ix_scholarships_category", "scholarships", ["category"])

    if "application_tracker_items" not in tables:
        op.create_table(
            "application_tracker_items",
            sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
            sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
            sa.Column("item_type", sa.String(length=30), nullable=False),
            sa.Column("reference_slug", sa.String(length=140), nullable=False, server_default=""),
            sa.Column("title", sa.String(length=240), nullable=False),
            sa.Column("status", sa.String(length=40), nullable=False, server_default="shortlisted"),
            sa.Column("deadline_date", sa.String(length=40), nullable=False, server_default=""),
            sa.Column("priority", sa.String(length=20), nullable=False, server_default="medium"),
            sa.Column("official_url", sa.String(length=300), nullable=False, server_default=""),
            sa.Column("notes", sa.Text(), nullable=False, server_default=""),
            sa.Column("checklist_json", sa.Text(), nullable=False, server_default="[]"),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        )
        op.create_index("ix_application_tracker_items_user_id", "application_tracker_items", ["user_id"])

    if "student_evaluation_feedback" not in tables:
        op.create_table(
            "student_evaluation_feedback",
            sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
            sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
            sa.Column("target_type", sa.String(length=40), nullable=False, server_default="platform"),
            sa.Column("target_id", sa.String(length=80), nullable=False, server_default=""),
            sa.Column("rating", sa.Integer(), nullable=False),
            sa.Column("helpful_accuracy", sa.String(length=40), nullable=False, server_default="accurate"),
            sa.Column("outcome_status", sa.String(length=40), nullable=False, server_default="exploring"),
            sa.Column("comment", sa.Text(), nullable=False, server_default=""),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        )
        op.create_index("ix_student_evaluation_feedback_user_id", "student_evaluation_feedback", ["user_id"])


def downgrade() -> None:
    op.drop_table("student_evaluation_feedback")
    op.drop_table("application_tracker_items")
    op.drop_table("scholarships")
    op.drop_table("entrance_exams")
