"""add community metrics snapshots and feature flag

Revision ID: cm001a2b3c4d
Revises: 96f57a9a90a5
Create Date: 2026-04-26

"""
from typing import Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "cm001a2b3c4d"
down_revision: Union[str, None] = "96f57a9a90a5"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create community_metrics_snapshots table
    op.create_table(
        "community_metrics_snapshots",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("period_start", sa.Date(), nullable=False),
        sa.Column("period_end", sa.Date(), nullable=False),
        sa.Column("period_type", sa.String(length=20), nullable=False),
        sa.Column("category", sa.String(length=50), nullable=False),
        sa.Column("metrics", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column(
            "computed_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column("branch_id", sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(
            ["branch_id"], ["branches.id"], ondelete="SET NULL"
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "period_start",
            "period_end",
            "period_type",
            "category",
            "branch_id",
            name="uq_cms_period_category_branch",
        ),
    )
    op.create_index(
        op.f("ix_community_metrics_snapshots_id"),
        "community_metrics_snapshots",
        ["id"],
        unique=False,
    )
    op.create_index(
        "ix_cms_period",
        "community_metrics_snapshots",
        ["period_type", "period_start", "period_end"],
        unique=False,
    )
    op.create_index(
        "ix_cms_category",
        "community_metrics_snapshots",
        ["category"],
        unique=False,
    )
    op.create_index(
        "ix_cms_branch",
        "community_metrics_snapshots",
        ["branch_id"],
        unique=False,
    )

    # Add community_outcomes_enabled feature flag
    op.add_column(
        "organization_features",
        sa.Column(
            "community_outcomes_enabled",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("true"),
        ),
    )


def downgrade() -> None:
    op.drop_column("organization_features", "community_outcomes_enabled")
    op.drop_index("ix_cms_branch", table_name="community_metrics_snapshots")
    op.drop_index("ix_cms_category", table_name="community_metrics_snapshots")
    op.drop_index("ix_cms_period", table_name="community_metrics_snapshots")
    op.drop_index(
        op.f("ix_community_metrics_snapshots_id"),
        table_name="community_metrics_snapshots",
    )
    op.drop_table("community_metrics_snapshots")
