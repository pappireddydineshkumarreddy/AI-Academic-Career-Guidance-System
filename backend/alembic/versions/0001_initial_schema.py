"""Initial CareerAI schema

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-11-29
"""
from alembic import op
import sqlalchemy as sa

revision = "0001_initial_schema"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(120), nullable=False),
        sa.Column("username", sa.String(80), nullable=False, unique=True),
        sa.Column("email", sa.String(180), nullable=False, unique=True),
        sa.Column("password_hash", sa.String(256), nullable=False),
        sa.Column("role", sa.String(20), nullable=False, server_default="student"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_table(
        "student_profiles",
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("grade_level", sa.String(40), nullable=False),
        sa.Column("tenth_marks", sa.Float(), nullable=False),
        sa.Column("twelfth_marks", sa.Float(), nullable=False),
        sa.Column("stream", sa.String(40), nullable=False),
        sa.Column("math_score", sa.Float(), nullable=False),
        sa.Column("physics_score", sa.Float(), nullable=False),
        sa.Column("chemistry_score", sa.Float(), nullable=False),
        sa.Column("biology_score", sa.Float(), nullable=False),
        sa.Column("cs_score", sa.Float(), nullable=False),
        sa.Column("problem_solving", sa.Float(), nullable=False),
        sa.Column("interests_json", sa.Text(), nullable=False),
        sa.Column("career_preferences_json", sa.Text(), nullable=False),
        sa.Column("higher_ed_preference", sa.String(80), nullable=False),
        sa.Column("preferred_locations_json", sa.Text(), nullable=False),
        sa.Column("budget_lpa_max", sa.Float(), nullable=False),
        sa.Column("skills_json", sa.Text(), nullable=False),
        sa.Column("certificates_json", sa.Text(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_table(
        "prediction_records",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("model_version", sa.String(40), nullable=False),
        sa.Column("input_features_json", sa.Text(), nullable=False),
        sa.Column("predicted_career", sa.String(120), nullable=False),
        sa.Column("top_recommendations_json", sa.Text(), nullable=False),
        sa.Column("probabilities_json", sa.Text(), nullable=False),
        sa.Column("readiness_score", sa.Float(), nullable=False),
        sa.Column("gemini_explanation", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_table(
        "colleges",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("slug", sa.String(140), nullable=False, unique=True),
        sa.Column("name", sa.String(240), nullable=False),
        sa.Column("short_name", sa.String(120), nullable=False),
        sa.Column("institution_type", sa.String(40), nullable=False),
        sa.Column("state", sa.String(80), nullable=False),
        sa.Column("city", sa.String(80), nullable=False),
        sa.Column("nirf_rank", sa.String(60), nullable=False),
        sa.Column("naac_grade", sa.String(60), nullable=False),
        sa.Column("courses_json", sa.Text(), nullable=False),
        sa.Column("entrance_exams_json", sa.Text(), nullable=False),
        sa.Column("eligibility_summary", sa.String(260), nullable=False),
        sa.Column("annual_fee_inr", sa.String(80), nullable=False),
        sa.Column("fee_numeric_lakh", sa.Float(), nullable=False),
        sa.Column("highest_ctc", sa.String(60), nullable=False),
        sa.Column("avg_ctc", sa.String(60), nullable=False),
        sa.Column("verification_status", sa.String(40), nullable=False),
        sa.Column("source_reference", sa.String(200), nullable=False),
        sa.Column("is_featured_premier", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_table(
        "courses",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("slug", sa.String(120), nullable=False, unique=True),
        sa.Column("title", sa.String(200), nullable=False),
        sa.Column("provider", sa.String(120), nullable=False),
        sa.Column("domain", sa.String(100), nullable=False),
        sa.Column("level", sa.String(60), nullable=False),
        sa.Column("duration", sa.String(60), nullable=False),
        sa.Column("skills_json", sa.Text(), nullable=False),
        sa.Column("career_slug", sa.String(80), nullable=False),
        sa.Column("url", sa.String(255), nullable=False),
    )
    op.create_table(
        "roadmaps",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("career_slug", sa.String(80), nullable=False),
        sa.Column("career_title", sa.String(160), nullable=False),
        sa.Column("timeline_summary", sa.String(120), nullable=False),
        sa.Column("ai_notes", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_table(
        "roadmap_stages",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("roadmap_id", sa.Integer(), sa.ForeignKey("roadmaps.id", ondelete="CASCADE"), nullable=False),
        sa.Column("stage_number", sa.Integer(), nullable=False),
        sa.Column("stage_label", sa.String(120), nullable=False),
        sa.Column("timeframe", sa.String(80), nullable=False),
        sa.Column("title", sa.String(220), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("completed", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("stage_order", sa.Integer(), nullable=False),
    )
    op.create_table(
        "saved_guidance",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("item_type", sa.String(30), nullable=False),
        sa.Column("item_id", sa.String(120), nullable=False),
        sa.Column("notes", sa.String(255), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_table(
        "chat_messages",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("role", sa.String(20), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("provider", sa.String(80), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_table(
        "support_tickets",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("category", sa.String(40), nullable=False),
        sa.Column("subject", sa.String(200), nullable=False),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("status", sa.String(30), nullable=False),
        sa.Column("admin_reply", sa.Text(), nullable=False),
        sa.Column("replied_by", sa.String(120), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_table(
        "audit_logs",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("actor_user_id", sa.Integer(), nullable=True),
        sa.Column("actor_email", sa.String(180), nullable=False),
        sa.Column("action", sa.String(80), nullable=False),
        sa.Column("resource", sa.String(120), nullable=False),
        sa.Column("details_json", sa.Text(), nullable=False),
        sa.Column("ip_address", sa.String(64), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )


def downgrade() -> None:
    for table in [
        "audit_logs",
        "support_tickets",
        "chat_messages",
        "saved_guidance",
        "roadmap_stages",
        "roadmaps",
        "courses",
        "colleges",
        "prediction_records",
        "student_profiles",
        "users",
    ]:
        op.drop_table(table)
