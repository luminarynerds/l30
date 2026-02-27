"""create patron_accounts and patron_transactions tables

Revision ID: addb5ba8ad2b
Revises:
Create Date: 2026-02-27 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = "addb5ba8ad2b"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

# Enum definitions matching app/models/patron_account.py
transactiontype_enum = sa.Enum(
    "deposit", "charge", "refund", "adjustment",
    name="transactiontype",
)
transactionstatus_enum = sa.Enum(
    "pending", "completed", "failed", "reversed",
    name="transactionstatus",
)
paymentmethod_enum = sa.Enum(
    "cash", "credit_card", "debit_card", "online", "system",
    name="paymentmethod",
)


def upgrade() -> None:
    # Create enum types first (the model uses create_type=False,
    # so Alembic must create them explicitly)
    transactiontype_enum.create(op.get_bind(), checkfirst=True)
    transactionstatus_enum.create(op.get_bind(), checkfirst=True)
    paymentmethod_enum.create(op.get_bind(), checkfirst=True)

    # ------------------------------------------------------------------
    # patron_accounts
    # ------------------------------------------------------------------
    op.create_table(
        "patron_accounts",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column(
            "patron_id",
            sa.Integer(),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
            unique=True,
        ),
        sa.Column(
            "balance",
            sa.Numeric(precision=10, scale=2),
            nullable=False,
            server_default=sa.text("0.00"),
        ),
        sa.Column(
            "total_deposited",
            sa.Numeric(precision=10, scale=2),
            nullable=False,
            server_default=sa.text("0.00"),
        ),
        sa.Column(
            "total_spent",
            sa.Numeric(precision=10, scale=2),
            nullable=False,
            server_default=sa.text("0.00"),
        ),
        sa.Column(
            "is_active",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("true"),
        ),
        sa.Column(
            "low_balance_threshold",
            sa.Numeric(precision=10, scale=2),
            nullable=False,
            server_default=sa.text("2.00"),
        ),
        sa.Column(
            "auto_reload_enabled",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("false"),
        ),
        sa.Column("auto_reload_amount", sa.Numeric(precision=10, scale=2), nullable=True),
        sa.Column("auto_reload_threshold", sa.Numeric(precision=10, scale=2), nullable=True),
        sa.Column("last_deposit_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("last_charge_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
    )

    # Indexes for patron_accounts
    op.create_index("ix_patron_accounts_id", "patron_accounts", ["id"])
    op.create_index("ix_patron_accounts_patron_id", "patron_accounts", ["patron_id"], unique=True)
    op.create_index("ix_patron_accounts_balance", "patron_accounts", ["balance"])

    # ------------------------------------------------------------------
    # patron_transactions
    # ------------------------------------------------------------------
    op.create_table(
        "patron_transactions",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column(
            "account_id",
            sa.Integer(),
            sa.ForeignKey("patron_accounts.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "transaction_type",
            transactiontype_enum,
            nullable=False,
        ),
        sa.Column(
            "status",
            transactionstatus_enum,
            nullable=False,
            server_default="completed",
        ),
        sa.Column("amount", sa.Numeric(precision=10, scale=2), nullable=False),
        sa.Column("balance_before", sa.Numeric(precision=10, scale=2), nullable=False),
        sa.Column("balance_after", sa.Numeric(precision=10, scale=2), nullable=False),
        sa.Column("payment_method", paymentmethod_enum, nullable=True),
        sa.Column("description", sa.String(length=500), nullable=False),
        sa.Column("reference_type", sa.String(length=50), nullable=True),
        sa.Column("reference_id", sa.Integer(), nullable=True),
        sa.Column(
            "processed_by_id",
            sa.Integer(),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("receipt_number", sa.String(length=100), nullable=True, unique=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
    )

    # Indexes for patron_transactions
    op.create_index("ix_patron_transactions_id", "patron_transactions", ["id"])
    op.create_index("ix_patron_transactions_account_id", "patron_transactions", ["account_id"])
    op.create_index("ix_patron_transactions_transaction_type", "patron_transactions", ["transaction_type"])
    op.create_index(
        "ix_patron_transactions_account_type",
        "patron_transactions",
        ["account_id", "transaction_type"],
    )
    op.create_index("ix_patron_transactions_created", "patron_transactions", ["created_at"])
    op.create_index(
        "ix_patron_transactions_reference",
        "patron_transactions",
        ["reference_type", "reference_id"],
    )


def downgrade() -> None:
    # Drop tables (indexes and foreign keys are dropped automatically)
    op.drop_table("patron_transactions")
    op.drop_table("patron_accounts")

    # Drop enum types
    paymentmethod_enum.drop(op.get_bind(), checkfirst=True)
    transactionstatus_enum.drop(op.get_bind(), checkfirst=True)
    transactiontype_enum.drop(op.get_bind(), checkfirst=True)
