"""Phase 13 Module 3: Student Resumes and Mock Interview Sessions tables

Revision ID: 0009_phase13_resume_interview
Revises: 0008_phase13_projects_internships
Create Date: 2026-11-29 21:55:00
"""
from alembic import op
import sqlalchemy as sa


revision = "0009_phase13_resume_interview"
down_revision = "0008_phase13_projects_internships"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    tables = set(inspector.get_table_names())

    if "student_resumes" not in tables:
        op.create_table(
            "student_resumes",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
            sa.Column("version_name", sa.String(length=120), nullable=False),
            sa.Column("target_role", sa.String(length=140), nullable=False, server_default=""),
            sa.Column("full_name", sa.String(length=120), nullable=False),
            sa.Column("email", sa.String(length=180), nullable=False),
            sa.Column("phone", sa.String(length=40), nullable=False, server_default=""),
            sa.Column("location", sa.String(length=120), nullable=False, server_default=""),
            sa.Column("linkedin_url", sa.String(length=240), nullable=False, server_default=""),
            sa.Column("github_url", sa.String(length=240), nullable=False, server_default=""),
            sa.Column("summary", sa.Text(), nullable=False, server_default=""),
            sa.Column("education_json", sa.Text(), nullable=False, server_default="[]"),
            sa.Column("skills_json", sa.Text(), nullable=False, server_default="[]"),
            sa.Column("projects_json", sa.Text(), nullable=False, server_default="[]"),
            sa.Column("certifications_json", sa.Text(), nullable=False, server_default="[]"),
            sa.Column("experience_json", sa.Text(), nullable=False, server_default="[]"),
            sa.Column("is_default", sa.Boolean(), nullable=False, server_default="0"),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        )
        op.create_index("ix_student_resumes_user_id", "student_resumes", ["user_id"])

    if "mock_interview_sessions" not in tables:
        op.create_table(
            "mock_interview_sessions",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
            sa.Column("career_slug", sa.String(length=80), nullable=False),
            sa.Column("course_or_domain", sa.String(length=140), nullable=False),
            sa.Column("interview_type", sa.String(length=30), nullable=False, server_default="technical"),
            sa.Column("resume_id", sa.Integer(), sa.ForeignKey("student_resumes.id", ondelete="SET NULL"), nullable=True),
            sa.Column("questions_json", sa.Text(), nullable=False, server_default="[]"),
            sa.Column("answers_json", sa.Text(), nullable=False, server_default="[]"),
            sa.Column("feedback_json", sa.Text(), nullable=False, server_default="{}"),
            sa.Column("overall_score", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("provider", sa.String(length=80), nullable=False, server_default="gemini-grounded-fallback"),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        )
        op.create_index("ix_mock_interview_sessions_user_id", "mock_interview_sessions", ["user_id"])


def downgrade() -> None:
    op.drop_table("mock_interview_sessions")
    op.drop_table("student_resumes")
