"""Phase 18 Stage B/D: Add User.token_version, revoked_tokens, and rate_limit_buckets

Revision ID: 0013_phase18_security_hardening
Revises: 0012_phase15_data_trust_fields
Create Date: 2026-11-30 18:40:00
"""
from alembic import op
import sqlalchemy as sa


revision = "0013_phase18_security_hardening"
down_revision = "0012_phase15_data_trust_fields"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    tables = set(inspector.get_table_names())

    if "users" in tables:
        user_cols = {c["name"] for c in inspector.get_columns("users")}
        if "token_version" not in user_cols:
            op.add_column("users", sa.Column("token_version", sa.Integer(), nullable=False, server_default="1"))

    if "revoked_tokens" not in tables:
        op.create_table(
            "revoked_tokens",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("jti", sa.String(length=64), nullable=False),
            sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
            sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("revoked_at", sa.DateTime(timezone=True), nullable=False),
        )
        op.create_index("ix_revoked_tokens_id", "revoked_tokens", ["id"])
        op.create_index("ix_revoked_tokens_jti", "revoked_tokens", ["jti"], unique=True)
        op.create_index("ix_revoked_tokens_user_id", "revoked_tokens", ["user_id"])

    if "rate_limit_buckets" not in tables:
        op.create_table(
            "rate_limit_buckets",
            sa.Column("bucket_key", sa.String(length=180), primary_key=True),
            sa.Column("window_start", sa.Float(), nullable=False),
            sa.Column("request_count", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("blocked_until", sa.Float(), nullable=False, server_default="0"),
            sa.Column("updated_at", sa.Float(), nullable=False),
        )


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    tables = set(inspector.get_table_names())

    if "rate_limit_buckets" in tables:
        op.drop_table("rate_limit_buckets")

    if "revoked_tokens" in tables:
        op.drop_index("ix_revoked_tokens_user_id", table_name="revoked_tokens")
        op.drop_index("ix_revoked_tokens_jti", table_name="revoked_tokens")
        op.drop_index("ix_revoked_tokens_id", table_name="revoked_tokens")
        op.drop_table("revoked_tokens")

    if "users" in tables:
        user_cols = {c["name"] for c in inspector.get_columns("users")}
        if "token_version" in user_cols:
            with op.batch_alter_table("users") as batch_op:
                batch_op.drop_column("token_version")
