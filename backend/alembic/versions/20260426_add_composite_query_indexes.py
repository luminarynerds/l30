"""add composite indexes for query performance

Revision ID: a1b2c3d4e5f6
Revises: 96f57a9a90a5
Create Date: 2026-04-26

Add composite indexes to reduce sequential scans on high-frequency query paths:
- collection_alerts: (catalog_item_id, alert_type, status)
- catalog_items: (title, author, publication_year)
- item_copies: (catalog_item_id, condition)
- weeding_candidates: (crew_score)
"""
from typing import Sequence, Union

from alembic import op


revision: str = "a1b2c3d4e5f6"
down_revision: Union[str, None] = "96f57a9a90a5"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_index(
        "ix_collection_alerts_item_type_status",
        "collection_alerts",
        ["catalog_item_id", "alert_type", "status"],
    )
    op.create_index(
        "ix_catalog_items_title_author_pubyear",
        "catalog_items",
        ["title", "author", "publication_year"],
    )
    op.create_index(
        "ix_item_copies_catalog_item_condition",
        "item_copies",
        ["catalog_item_id", "condition"],
    )
    op.create_index(
        "ix_weeding_candidates_crew_score",
        "weeding_candidates",
        ["crew_score"],
    )


def downgrade() -> None:
    op.drop_index("ix_weeding_candidates_crew_score", table_name="weeding_candidates")
    op.drop_index("ix_item_copies_catalog_item_condition", table_name="item_copies")
    op.drop_index("ix_catalog_items_title_author_pubyear", table_name="catalog_items")
    op.drop_index("ix_collection_alerts_item_type_status", table_name="collection_alerts")
