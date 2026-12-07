"""Phase 13 Module 2: Projects and Internships Hub tables

Revision ID: 0008_phase13_projects_internships
Revises: 0007_phase13_course_comparison
Create Date: 2026-11-29 21:48:00
"""
from alembic import op
import sqlalchemy as sa


revision = "0008_phase13_projects_internships"
down_revision = "0007_phase13_course_comparison"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    tables = set(inspector.get_table_names())

    if "projects" not in tables:
        op.create_table(
            "projects",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("slug", sa.String(length=120), nullable=False, unique=True),
            sa.Column("title", sa.String(length=220), nullable=False),
            sa.Column("domain", sa.String(length=80), nullable=False),
            sa.Column("career_slug", sa.String(length=80), nullable=False),
            sa.Column("level", sa.String(length=30), nullable=False),
            sa.Column("objective", sa.Text(), nullable=False),
            sa.Column("required_skills_json", sa.Text(), nullable=False, server_default="[]"),
            sa.Column("tech_stack_json", sa.Text(), nullable=False, server_default="[]"),
            sa.Column("implementation_steps_json", sa.Text(), nullable=False, server_default="[]"),
            sa.Column("resources_json", sa.Text(), nullable=False, server_default="[]"),
            sa.Column("estimated_duration", sa.String(length=60), nullable=False, server_default="2-3 Weeks"),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        )
        op.create_index("ix_projects_slug", "projects", ["slug"], unique=True)
        op.create_index("ix_projects_domain", "projects", ["domain"])

    if "student_project_progress" not in tables:
        op.create_table(
            "student_project_progress",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
            sa.Column("project_id", sa.Integer(), sa.ForeignKey("projects.id", ondelete="CASCADE"), nullable=False),
            sa.Column("status", sa.String(length=30), nullable=False, server_default="saved"),
            sa.Column("github_url", sa.String(length=300), nullable=False, server_default=""),
            sa.Column("notes", sa.Text(), nullable=False, server_default=""),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
            sa.UniqueConstraint("user_id", "project_id", name="uq_user_project_progress"),
        )

    if "internships" not in tables:
        op.create_table(
            "internships",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("slug", sa.String(length=120), nullable=False, unique=True),
            sa.Column("title", sa.String(length=240), nullable=False),
            sa.Column("organization", sa.String(length=180), nullable=False),
            sa.Column("domain", sa.String(length=80), nullable=False),
            sa.Column("career_slug", sa.String(length=80), nullable=False),
            sa.Column("location", sa.String(length=120), nullable=False),
            sa.Column("mode", sa.String(length=40), nullable=False),
            sa.Column("duration", sa.String(length=80), nullable=False),
            sa.Column("eligibility_summary", sa.Text(), nullable=False, server_default=""),
            sa.Column("skills_json", sa.Text(), nullable=False, server_default="[]"),
            sa.Column("stipend_or_type", sa.String(length=140), nullable=False),
            sa.Column("application_url", sa.String(length=300), nullable=False, server_default=""),
            sa.Column("source_reference", sa.String(length=220), nullable=False, server_default=""),
            sa.Column("verification_status", sa.String(length=40), nullable=False, server_default="unverified"),
            sa.Column("expires_at", sa.String(length=40), nullable=False, server_default=""),
            sa.Column("verified_at", sa.String(length=40), nullable=False, server_default=""),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        )
        op.create_index("ix_internships_slug", "internships", ["slug"], unique=True)
        op.create_index("ix_internships_domain", "internships", ["domain"])

    if "student_internship_tracker" not in tables:
        op.create_table(
            "student_internship_tracker",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
            sa.Column("internship_id", sa.Integer(), sa.ForeignKey("internships.id", ondelete="CASCADE"), nullable=False),
            sa.Column("status", sa.String(length=30), nullable=False, server_default="saved"),
            sa.Column("notes", sa.Text(), nullable=False, server_default=""),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
            sa.UniqueConstraint("user_id", "internship_id", name="uq_user_internship_tracker"),
        )


def downgrade() -> None:
    op.drop_table("student_internship_tracker")
    op.drop_table("internships")
    op.drop_table("student_project_progress")
    op.drop_table("projects")
