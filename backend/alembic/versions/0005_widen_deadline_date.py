"""Widen application_tracker_items.deadline_date to 180 characters.

Revision ID: 0005_widen_deadline_date
Revises: 0004_master_vision_ecosystem
Create Date: 2026-11-29 18:40:00
"""
from alembic import op
import sqlalchemy as sa

revision = "0005_widen_deadline_date"
down_revision = "0004_master_vision_ecosystem"
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table("application_tracker_items") as batch_op:
        batch_op.alter_column(
            "deadline_date",
            existing_type=sa.String(length=40),
            type_=sa.String(length=180),
            existing_nullable=False,
        )


def downgrade() -> None:
    with op.batch_alter_table("application_tracker_items") as batch_op:
        batch_op.alter_column(
            "deadline_date",
            existing_type=sa.String(length=180),
            type_=sa.String(length=40),
            existing_nullable=False,
        )
