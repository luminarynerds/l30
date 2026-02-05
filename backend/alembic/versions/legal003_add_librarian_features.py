"""
Add librarian-recommended features to legal collections

Phase 1.5: Add cost tracking, resource details, and last reviewed date
to support transparency about costs and build trust with users.

Features added:
- Cost tracking (min, max, description, fee waiver availability)
- Resource details (list of what's inside)
- Last reviewed date (transparency about content freshness)

Revision ID: legal003
Revises: legal002
Create Date: 2026-02-04
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSONB

revision: str = 'legal003'
down_revision: Union[str, None] = 'legal002'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add librarian features to legal_collections table."""
    # Add cost tracking columns
    op.add_column('legal_collections',
        sa.Column('estimated_cost_min', sa.Integer(), nullable=False, server_default='0')
    )
    op.add_column('legal_collections',
        sa.Column('estimated_cost_max', sa.Integer(), nullable=True)
    )
    op.add_column('legal_collections',
        sa.Column('cost_description', sa.String(255), nullable=True)
    )
    op.add_column('legal_collections',
        sa.Column('fee_waiver_available', sa.Boolean(), nullable=False, server_default='true')
    )

    # Add resource details (what's inside)
    op.add_column('legal_collections',
        sa.Column('resource_details', JSONB(), nullable=False, server_default='[]')
    )

    # Add trust indicator
    op.add_column('legal_collections',
        sa.Column('last_reviewed_date', sa.DateTime(timezone=True), nullable=True)
    )


def downgrade() -> None:
    """Remove librarian features from legal_collections table."""
    op.drop_column('legal_collections', 'last_reviewed_date')
    op.drop_column('legal_collections', 'resource_details')
    op.drop_column('legal_collections', 'fee_waiver_available')
    op.drop_column('legal_collections', 'cost_description')
    op.drop_column('legal_collections', 'estimated_cost_max')
    op.drop_column('legal_collections', 'estimated_cost_min')
