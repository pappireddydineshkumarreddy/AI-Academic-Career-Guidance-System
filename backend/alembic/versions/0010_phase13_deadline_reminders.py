"""Phase 13 Module 4: Automated Deadline Reminders and Preferences tables

Revision ID: 0010_phase13_deadline_reminders
Revises: 0009_phase13_resume_interview
Create Date: 2026-11-29 22:02:00
"""
from alembic import op
import sqlalchemy as sa


revision = "0010_phase13_deadline_reminders"
down_revision = "0009_phase13_resume_interview"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    tables = set(inspector.get_table_names())

    if "reminder_preferences" not in tables:
        op.create_table(
            "reminder_preferences",
            sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
            sa.Column("enabled", sa.Boolean(), nullable=False, server_default="1"),
            sa.Column("lead_days_json", sa.Text(), nullable=False, server_default="[30, 14, 7, 3, 1]"),
            sa.Column("timezone", sa.String(length=80), nullable=False, server_default="Asia/Kolkata"),
            sa.Column("include_exams", sa.Boolean(), nullable=False, server_default="1"),
            sa.Column("include_scholarships", sa.Boolean(), nullable=False, server_default="1"),
            sa.Column("include_applications", sa.Boolean(), nullable=False, server_default="1"),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        )

    if "deadline_notifications" not in tables:
        op.create_table(
            "deadline_notifications",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
            sa.Column("source_type", sa.String(length=30), nullable=False),
            sa.Column("source_id", sa.String(length=120), nullable=False),
            sa.Column("title", sa.String(length=240), nullable=False),
            sa.Column("deadline_iso", sa.String(length=40), nullable=False, server_default=""),
            sa.Column("deadline_display", sa.String(length=180), nullable=False, server_default=""),
            sa.Column("trigger_window_days", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("dedupe_key", sa.String(length=180), nullable=False),
            sa.Column("channel", sa.String(length=30), nullable=False, server_default="in_app"),
            sa.Column("status", sa.String(length=30), nullable=False, server_default="unread"),
            sa.Column("message", sa.Text(), nullable=False, server_default=""),
            sa.Column("official_url", sa.String(length=300), nullable=False, server_default=""),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("read_at", sa.DateTime(timezone=True), nullable=True),
            sa.UniqueConstraint("user_id", "dedupe_key", name="uq_user_deadline_dedupe"),
        )
        op.create_index("ix_deadline_notifications_user_id", "deadline_notifications", ["user_id"])


def downgrade() -> None:
    op.drop_table("deadline_notifications")
    op.drop_table("reminder_preferences")
