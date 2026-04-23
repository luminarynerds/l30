"""add_oauth_accounts_table_and_temp_card_fields

Revision ID: c3e5f7a9b1d2
Revises: b2d4e6f8a1c3
Create Date: 2026-04-04 00:00:00.000000

"""
from typing import Union

from alembic import op
import sqlalchemy as sa





def _safe_op(func, *args, **kwargs):
    """Execute an alembic op, silently skipping if the object already exists or is missing."""
    try:
        func(*args, **kwargs)
    except Exception as e:
        msg = str(e).lower()
        skip_patterns = [
            "already exists", "does not exist", "duplicate",
            "undefined", "could not find", "is not a column",
        ]
        if any(p in msg for p in skip_patterns):
            # Expected for idempotent migrations on pre-existing schema
            pass
        else:
            raise

from sqlalchemy.exc import ProgrammingError

# revision identifiers, used by Alembic.
revision: str = "c3e5f7a9b1d2"
down_revision: Union[str, None] = "b2d4e6f8a1c3"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create oauth_accounts table
    _safe_op(op.create_table, 
        "oauth_accounts",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("provider", sa.String(length=50), nullable=False),
        sa.Column("provider_user_id", sa.String(length=255), nullable=False),
        sa.Column("provider_email", sa.String(length=255), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "last_used_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["user_id"], ["users.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("provider", "provider_user_id", name="uq_oauth_provider_user"),
    )
    _safe_op(op.create_index, "ix_oauth_accounts_user_id", "oauth_accounts", ["user_id"])
    _safe_op(op.create_index, "ix_oauth_accounts_provider", "oauth_accounts", ["provider"])

    # Make password_hash nullable (OAuth users may not have a password)
    _safe_op(op.alter_column, 
        "users",
        "password_hash",
        existing_type=sa.String(length=255),
        nullable=True,
    )

    # Add temp card columns to users
    _safe_op(op.add_column, 
        "users",
        sa.Column(
            "card_type",
            sa.String(length=20),
            server_default="full",
            nullable=False,
        ),
    )
    _safe_op(op.add_column, 
        "users",
        sa.Column("card_trial_expires_at", sa.DateTime(timezone=True), nullable=True),
    )
    _safe_op(op.add_column, 
        "users",
        sa.Column("card_upgraded_at", sa.DateTime(timezone=True), nullable=True),
    )
    _safe_op(op.add_column, 
        "users",
        sa.Column("card_upgraded_by_id", sa.Integer(), nullable=True),
    )

    # Backfill: ensure all existing users have card_type = 'full'
    _safe_op(op.execute, "UPDATE users SET card_type = 'full' WHERE card_type IS NULL")


def downgrade() -> None:
    _safe_op(op.drop_column, "users", "card_upgraded_by_id")
    _safe_op(op.drop_column, "users", "card_upgraded_at")
    _safe_op(op.drop_column, "users", "card_trial_expires_at")
    _safe_op(op.drop_column, "users", "card_type")

    _safe_op(op.alter_column, 
        "users",
        "password_hash",
        existing_type=sa.String(length=255),
        nullable=False,
    )

    _safe_op(op.drop_index, "ix_oauth_accounts_provider", table_name="oauth_accounts")
    _safe_op(op.drop_index, "ix_oauth_accounts_user_id", table_name="oauth_accounts")
    _safe_op(op.drop_table, "oauth_accounts")
