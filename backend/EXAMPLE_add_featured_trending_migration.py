"""
EXAMPLE MIGRATION FILE - NOT YET APPLIED

This is what the migration would look like to add featured/trending support.
To use this:
1. Copy to alembic/versions/ with proper revision ID
2. Update revision IDs
3. Run: alembic upgrade head

Filename: alembic/versions/XXXXXX_add_featured_trending_fields.py
"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'XXXXXX'  # Will be generated
down_revision = '75a89c68a0dd'  # Update to latest migration
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Add featured, trending, and collections support."""

    # ========================================================================
    # PHASE 1: Add featured fields to catalog_items table
    # ========================================================================

    print("Adding featured/staff pick fields to catalog_items...")

    op.add_column('catalog_items',
        sa.Column('is_featured', sa.Boolean(), nullable=False, server_default='false')
    )
    op.add_column('catalog_items',
        sa.Column('is_staff_pick', sa.Boolean(), nullable=False, server_default='false')
    )
    op.add_column('catalog_items',
        sa.Column('featured_until', sa.DateTime(timezone=True), nullable=True)
    )
    op.add_column('catalog_items',
        sa.Column('featured_order', sa.Integer(), nullable=False, server_default='0')
    )
    op.add_column('catalog_items',
        sa.Column('featured_note', sa.String(255), nullable=True)
    )
    op.add_column('catalog_items',
        sa.Column('featured_at', sa.DateTime(timezone=True), nullable=True)
    )
    op.add_column('catalog_items',
        sa.Column('featured_by_id', sa.Integer(), nullable=True)
    )

    # Add indexes for performance
    op.create_index('ix_catalog_items_is_featured', 'catalog_items', ['is_featured'])
    op.create_index('ix_catalog_items_is_staff_pick', 'catalog_items', ['is_staff_pick'])
    op.create_index('ix_catalog_items_featured_order', 'catalog_items', ['featured_order'])

    # Add foreign key
    op.create_foreign_key(
        'fk_catalog_items_featured_by_id',
        'catalog_items', 'users',
        ['featured_by_id'], ['id']
    )

    # ========================================================================
    # PHASE 2: Create collections table
    # ========================================================================

    print("Creating collections table...")

    op.create_table('collections',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(200), nullable=False),
        sa.Column('slug', sa.String(100), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('collection_type', sa.String(50), nullable=False),
        sa.Column('is_public', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('display_order', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('icon', sa.String(50), nullable=True),
        sa.Column('color', sa.String(20), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ),
        sa.PrimaryKeyConstraint('id')
    )

    op.create_index('ix_collections_id', 'collections', ['id'])
    op.create_index('ix_collections_slug', 'collections', ['slug'], unique=True)
    op.create_index('ix_collections_collection_type', 'collections', ['collection_type'])
    op.create_index('ix_collections_is_active', 'collections', ['is_active'])

    # ========================================================================
    # PHASE 3: Create collection_items table
    # ========================================================================

    print("Creating collection_items table...")

    op.create_table('collection_items',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('collection_id', sa.Integer(), nullable=False),
        sa.Column('catalog_item_id', sa.Integer(), nullable=False),
        sa.Column('item_order', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('curator_note', sa.Text(), nullable=True),
        sa.Column('added_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('added_by_id', sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(['collection_id'], ['collections.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['catalog_item_id'], ['catalog_items.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['added_by_id'], ['users.id'], ),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('collection_id', 'catalog_item_id', name='uq_collection_catalog_item')
    )

    op.create_index('ix_collection_items_id', 'collection_items', ['id'])
    op.create_index('ix_collection_items_collection_id', 'collection_items', ['collection_id'])
    op.create_index('ix_collection_items_catalog_item_id', 'collection_items', ['catalog_item_id'])

    print("Migration completed successfully!")


def downgrade() -> None:
    """Remove featured, trending, and collections support."""

    # Drop collection tables (in reverse order)
    op.drop_index('ix_collection_items_catalog_item_id', 'collection_items')
    op.drop_index('ix_collection_items_collection_id', 'collection_items')
    op.drop_index('ix_collection_items_id', 'collection_items')
    op.drop_table('collection_items')

    op.drop_index('ix_collections_is_active', 'collections')
    op.drop_index('ix_collections_collection_type', 'collections')
    op.drop_index('ix_collections_slug', 'collections')
    op.drop_index('ix_collections_id', 'collections')
    op.drop_table('collections')

    # Drop featured fields from catalog_items
    op.drop_constraint('fk_catalog_items_featured_by_id', 'catalog_items', type_='foreignkey')
    op.drop_index('ix_catalog_items_featured_order', 'catalog_items')
    op.drop_index('ix_catalog_items_is_staff_pick', 'catalog_items')
    op.drop_index('ix_catalog_items_is_featured', 'catalog_items')

    op.drop_column('catalog_items', 'featured_by_id')
    op.drop_column('catalog_items', 'featured_at')
    op.drop_column('catalog_items', 'featured_note')
    op.drop_column('catalog_items', 'featured_order')
    op.drop_column('catalog_items', 'featured_until')
    op.drop_column('catalog_items', 'is_staff_pick')
    op.drop_column('catalog_items', 'is_featured')
