"""rename metislib columns to metislib

Revision ID: c4e8f2a1b7d3
Revises: 99e2ebcb9d2c, f7a3b1c9d2e5
Create Date: 2026-03-30 00:00:00.000000

"""
from typing import Union
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "c4e8f2a1b7d3"
down_revision: Union[tuple, None] = ("99e2ebcb9d2c", "f7a3b1c9d2e5")
branch_labels = None
depends_on = None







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

def upgrade() -> None:
    # indie_authors table — IndieEbook.metislib_ebook_id
    _safe_op(op.alter_column, 
        "indie_ebooks",
        "metislib_ebook_id",
        new_column_name="metislib_ebook_id",
    )

    # indie_ebook_borrows table — IndieEbookBorrow.metislib_borrow_id
    _safe_op(op.alter_column, 
        "indie_ebook_borrows",
        "metislib_borrow_id",
        new_column_name="metislib_borrow_id",
    )

    # patron_author_follows table — PatronAuthorFollow.metislib_author_id
    _safe_op(op.alter_column, 
        "patron_author_follows",
        "metislib_author_id",
        new_column_name="metislib_author_id",
    )

    # patron_favorites table — PatronFavorite.metislib_content_id
    _safe_op(op.alter_column, 
        "patron_favorites",
        "metislib_content_id",
        new_column_name="metislib_content_id",
    )

    # reading_list_items table — ReadingListItem.metislib_content_id
    _safe_op(op.alter_column, 
        "reading_list_items",
        "metislib_content_id",
        new_column_name="metislib_content_id",
    )

    # author_updates table — AuthorUpdate.metislib_author_id, .metislib_content_id
    _safe_op(op.alter_column, 
        "author_updates",
        "metislib_author_id",
        new_column_name="metislib_author_id",
    )
    _safe_op(op.alter_column, 
        "author_updates",
        "metislib_content_id",
        new_column_name="metislib_content_id",
    )

    # editorial_features table — EditorialFeature.metislib_author_id, .metislib_content_ids
    _safe_op(op.alter_column, 
        "editorial_features",
        "metislib_author_id",
        new_column_name="metislib_author_id",
    )
    _safe_op(op.alter_column, 
        "editorial_features",
        "metislib_content_ids",
        new_column_name="metislib_content_ids",
    )

    # ebook_featured table — EbookFeatured.metislib_ebook_id
    _safe_op(op.alter_column, 
        "ebook_featured",
        "metislib_ebook_id",
        new_column_name="metislib_ebook_id",
    )

    # ebook_collection_items table — EbookCollectionItem.metislib_ebook_id
    # Also rename the unique constraint to reflect new column name
    _safe_op(op.drop_constraint, "uq_collection_ebook", "ebook_collection_items")
    _safe_op(op.alter_column, 
        "ebook_collection_items",
        "metislib_ebook_id",
        new_column_name="metislib_ebook_id",
    )
    _safe_op(op.create_unique_constraint, 
        "uq_collection_ebook",
        "ebook_collection_items",
        ["collection_id", "metislib_ebook_id"],
    )

    # overflow_purchases table — OverflowPurchase.metislib_ebook_id, .metislib_access_id
    _safe_op(op.alter_column, 
        "overflow_purchases",
        "metislib_ebook_id",
        new_column_name="metislib_ebook_id",
    )
    _safe_op(op.alter_column, 
        "overflow_purchases",
        "metislib_access_id",
        new_column_name="metislib_access_id",
    )

    # events table — Event.metislib_ama_session_id
    _safe_op(op.alter_column, 
        "events",
        "metislib_ama_session_id",
        new_column_name="metislib_ama_session_id",
    )

    # Update data: ebook_checkout_log.source values
    _safe_op(op.execute, 
        "UPDATE ebook_checkout_log SET source = 'metislib' WHERE source = 'metislib'"
    )


def downgrade() -> None:
    # Reverse data change
    _safe_op(op.execute, 
        "UPDATE ebook_checkout_log SET source = 'metislib' WHERE source = 'metislib'"
    )

    # events
    _safe_op(op.alter_column, 
        "events",
        "metislib_ama_session_id",
        new_column_name="metislib_ama_session_id",
    )

    # overflow_purchases
    _safe_op(op.alter_column, 
        "overflow_purchases",
        "metislib_access_id",
        new_column_name="metislib_access_id",
    )
    _safe_op(op.alter_column, 
        "overflow_purchases",
        "metislib_ebook_id",
        new_column_name="metislib_ebook_id",
    )

    # ebook_collection_items
    _safe_op(op.drop_constraint, "uq_collection_ebook", "ebook_collection_items")
    _safe_op(op.alter_column, 
        "ebook_collection_items",
        "metislib_ebook_id",
        new_column_name="metislib_ebook_id",
    )
    _safe_op(op.create_unique_constraint, 
        "uq_collection_ebook",
        "ebook_collection_items",
        ["collection_id", "metislib_ebook_id"],
    )

    # ebook_featured
    _safe_op(op.alter_column, 
        "ebook_featured",
        "metislib_ebook_id",
        new_column_name="metislib_ebook_id",
    )

    # editorial_features
    _safe_op(op.alter_column, 
        "editorial_features",
        "metislib_content_ids",
        new_column_name="metislib_content_ids",
    )
    _safe_op(op.alter_column, 
        "editorial_features",
        "metislib_author_id",
        new_column_name="metislib_author_id",
    )

    # author_updates
    _safe_op(op.alter_column, 
        "author_updates",
        "metislib_content_id",
        new_column_name="metislib_content_id",
    )
    _safe_op(op.alter_column, 
        "author_updates",
        "metislib_author_id",
        new_column_name="metislib_author_id",
    )

    # reading_list_items
    _safe_op(op.alter_column, 
        "reading_list_items",
        "metislib_content_id",
        new_column_name="metislib_content_id",
    )

    # patron_favorites
    _safe_op(op.alter_column, 
        "patron_favorites",
        "metislib_content_id",
        new_column_name="metislib_content_id",
    )

    # patron_author_follows
    _safe_op(op.alter_column, 
        "patron_author_follows",
        "metislib_author_id",
        new_column_name="metislib_author_id",
    )

    # indie_ebook_borrows
    _safe_op(op.alter_column, 
        "indie_ebook_borrows",
        "metislib_borrow_id",
        new_column_name="metislib_borrow_id",
    )

    # indie_ebooks
    _safe_op(op.alter_column, 
        "indie_ebooks",
        "metislib_ebook_id",
        new_column_name="metislib_ebook_id",
    )
