"""Add unique constraints and query indexes

Revision ID: 0002_constraints_and_indexes
Revises: 0001_initial_schema
Create Date: 2026-11-29
"""
from alembic import op

revision = "0002_constraints_and_indexes"
down_revision = "0001_initial_schema"
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table("saved_guidance") as batch_op:
        batch_op.create_unique_constraint("uq_user_saved_item", ["user_id", "item_type", "item_id"])

    op.create_index("ix_colleges_institution_type", "colleges", ["institution_type"])
    op.create_index("ix_colleges_state", "colleges", ["state"])
    op.create_index("ix_prediction_records_user_id", "prediction_records", ["user_id"])
    op.create_index("ix_support_tickets_user_id", "support_tickets", ["user_id"])
    op.create_index("ix_audit_logs_action", "audit_logs", ["action"])


def downgrade() -> None:
    op.drop_index("ix_audit_logs_action", table_name="audit_logs")
    op.drop_index("ix_support_tickets_user_id", table_name="support_tickets")
    op.drop_index("ix_prediction_records_user_id", table_name="prediction_records")
    op.drop_index("ix_colleges_state", table_name="colleges")
    op.drop_index("ix_colleges_institution_type", table_name="colleges")
    with op.batch_alter_table("saved_guidance") as batch_op:
        batch_op.drop_constraint("uq_user_saved_item", type_="unique")
