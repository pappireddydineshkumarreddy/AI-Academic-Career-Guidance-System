"""Add website_url, admissions_url, contact_info, and verified_at columns to colleges.

Revision ID: 0003_college_urls_audit
Revises: 0002_constraints_and_indexes
Create Date: 2026-11-29 16:15:00
"""
from alembic import op
import sqlalchemy as sa

revision = "0003_college_urls_audit"
down_revision = "0002_constraints_and_indexes"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    existing = {col["name"] for col in inspector.get_columns("colleges")}

    with op.batch_alter_table("colleges") as batch_op:
        if "website_url" not in existing:
            batch_op.add_column(sa.Column("website_url", sa.String(length=300), nullable=False, server_default=""))
        if "admissions_url" not in existing:
            batch_op.add_column(sa.Column("admissions_url", sa.String(length=300), nullable=False, server_default=""))
        if "contact_info" not in existing:
            batch_op.add_column(sa.Column("contact_info", sa.String(length=240), nullable=False, server_default=""))
        if "verified_at" not in existing:
            batch_op.add_column(sa.Column("verified_at", sa.String(length=40), nullable=False, server_default=""))


def downgrade() -> None:
    with op.batch_alter_table("colleges") as batch_op:
        batch_op.drop_column("verified_at")
        batch_op.drop_column("contact_info")
        batch_op.drop_column("admissions_url")
        batch_op.drop_column("website_url")
