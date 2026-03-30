"""rename metislib columns to liberlibrary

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


def upgrade() -> None:
    # indie_authors table — IndieEbook.metislib_ebook_id
    op.alter_column(
        "indie_ebooks",
        "metislib_ebook_id",
        new_column_name="liberlibrary_ebook_id",
    )

    # indie_ebook_borrows table — IndieEbookBorrow.metislib_borrow_id
    op.alter_column(
        "indie_ebook_borrows",
        "metislib_borrow_id",
        new_column_name="liberlibrary_borrow_id",
    )

    # patron_author_follows table — PatronAuthorFollow.metislib_author_id
    op.alter_column(
        "patron_author_follows",
        "metislib_author_id",
        new_column_name="liberlibrary_author_id",
    )

    # patron_favorites table — PatronFavorite.metislib_content_id
    op.alter_column(
        "patron_favorites",
        "metislib_content_id",
        new_column_name="liberlibrary_content_id",
    )

    # reading_list_items table — ReadingListItem.metislib_content_id
    op.alter_column(
        "reading_list_items",
        "metislib_content_id",
        new_column_name="liberlibrary_content_id",
    )

    # author_updates table — AuthorUpdate.metislib_author_id, .metislib_content_id
    op.alter_column(
        "author_updates",
        "metislib_author_id",
        new_column_name="liberlibrary_author_id",
    )
    op.alter_column(
        "author_updates",
        "metislib_content_id",
        new_column_name="liberlibrary_content_id",
    )

    # editorial_features table — EditorialFeature.metislib_author_id, .metislib_content_ids
    op.alter_column(
        "editorial_features",
        "metislib_author_id",
        new_column_name="liberlibrary_author_id",
    )
    op.alter_column(
        "editorial_features",
        "metislib_content_ids",
        new_column_name="liberlibrary_content_ids",
    )

    # ebook_featured table — EbookFeatured.metislib_ebook_id
    op.alter_column(
        "ebook_featured",
        "metislib_ebook_id",
        new_column_name="liberlibrary_ebook_id",
    )

    # ebook_collection_items table — EbookCollectionItem.metislib_ebook_id
    # Also rename the unique constraint to reflect new column name
    op.drop_constraint("uq_collection_ebook", "ebook_collection_items")
    op.alter_column(
        "ebook_collection_items",
        "metislib_ebook_id",
        new_column_name="liberlibrary_ebook_id",
    )
    op.create_unique_constraint(
        "uq_collection_ebook",
        "ebook_collection_items",
        ["collection_id", "liberlibrary_ebook_id"],
    )

    # overflow_purchases table — OverflowPurchase.metislib_ebook_id, .metislib_access_id
    op.alter_column(
        "overflow_purchases",
        "metislib_ebook_id",
        new_column_name="liberlibrary_ebook_id",
    )
    op.alter_column(
        "overflow_purchases",
        "metislib_access_id",
        new_column_name="liberlibrary_access_id",
    )

    # events table — Event.metislib_ama_session_id
    op.alter_column(
        "events",
        "metislib_ama_session_id",
        new_column_name="liberlibrary_ama_session_id",
    )

    # Update data: ebook_checkout_log.source values
    op.execute(
        "UPDATE ebook_checkout_log SET source = 'liberlibrary' WHERE source = 'metislib'"
    )


def downgrade() -> None:
    # Reverse data change
    op.execute(
        "UPDATE ebook_checkout_log SET source = 'metislib' WHERE source = 'liberlibrary'"
    )

    # events
    op.alter_column(
        "events",
        "liberlibrary_ama_session_id",
        new_column_name="metislib_ama_session_id",
    )

    # overflow_purchases
    op.alter_column(
        "overflow_purchases",
        "liberlibrary_access_id",
        new_column_name="metislib_access_id",
    )
    op.alter_column(
        "overflow_purchases",
        "liberlibrary_ebook_id",
        new_column_name="metislib_ebook_id",
    )

    # ebook_collection_items
    op.drop_constraint("uq_collection_ebook", "ebook_collection_items")
    op.alter_column(
        "ebook_collection_items",
        "liberlibrary_ebook_id",
        new_column_name="metislib_ebook_id",
    )
    op.create_unique_constraint(
        "uq_collection_ebook",
        "ebook_collection_items",
        ["collection_id", "metislib_ebook_id"],
    )

    # ebook_featured
    op.alter_column(
        "ebook_featured",
        "liberlibrary_ebook_id",
        new_column_name="metislib_ebook_id",
    )

    # editorial_features
    op.alter_column(
        "editorial_features",
        "liberlibrary_content_ids",
        new_column_name="metislib_content_ids",
    )
    op.alter_column(
        "editorial_features",
        "liberlibrary_author_id",
        new_column_name="metislib_author_id",
    )

    # author_updates
    op.alter_column(
        "author_updates",
        "liberlibrary_content_id",
        new_column_name="metislib_content_id",
    )
    op.alter_column(
        "author_updates",
        "liberlibrary_author_id",
        new_column_name="metislib_author_id",
    )

    # reading_list_items
    op.alter_column(
        "reading_list_items",
        "liberlibrary_content_id",
        new_column_name="metislib_content_id",
    )

    # patron_favorites
    op.alter_column(
        "patron_favorites",
        "liberlibrary_content_id",
        new_column_name="metislib_content_id",
    )

    # patron_author_follows
    op.alter_column(
        "patron_author_follows",
        "liberlibrary_author_id",
        new_column_name="metislib_author_id",
    )

    # indie_ebook_borrows
    op.alter_column(
        "indie_ebook_borrows",
        "liberlibrary_borrow_id",
        new_column_name="metislib_borrow_id",
    )

    # indie_ebooks
    op.alter_column(
        "indie_ebooks",
        "liberlibrary_ebook_id",
        new_column_name="metislib_ebook_id",
    )
