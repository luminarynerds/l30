"""Add vector embedding tables for AI-powered semantic search.

Revision ID: b7e3f1a2c4d5
Revises: b3f7a9c2d1e4
Create Date: 2026-02-07 22:15:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'b7e3f1a2c4d5'
down_revision = 'b3f7a9c2d1e4'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create pgvector extension if it doesn't exist
    op.execute('CREATE EXTENSION IF NOT EXISTS vector')

    # Create text_embeddings table for storing embeddings of catalog items
    op.create_table(
        'text_embeddings',
        sa.Column('id', sa.Integer(), nullable=False, primary_key=True, index=True),
        sa.Column('entity_type', sa.String(50), nullable=False, index=True),  # 'catalog_item', 'title', 'author', etc.
        sa.Column('entity_id', sa.Integer(), nullable=False, index=True),
        sa.Column('text_content', sa.Text(), nullable=False),  # The text that was embedded
        sa.Column('text_hash', sa.String(64), nullable=False, index=True),  # SHA256 hash for dedup
        sa.Column('embedding', postgresql.UUID(as_uuid=False), nullable=True),  # Will store vector as bytea for pgvector
        sa.Column('embedding_model', sa.String(100), nullable=False, default='claude-3-small'),
        sa.Column('embedding_dimension', sa.Integer(), nullable=False, default=1536),  # Claude embeddings dimension
        sa.Column('is_generated', sa.Boolean(), nullable=False, default=False, index=True),
        sa.Column('generated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('retry_count', sa.Integer(), nullable=False, default=0),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.UniqueConstraint('entity_type', 'entity_id', 'text_hash', name='unique_entity_embedding'),
    )

    # Create embedding_metadata table for tracking embedding generation progress
    op.create_table(
        'embedding_metadata',
        sa.Column('id', sa.Integer(), nullable=False, primary_key=True, index=True),
        sa.Column('entity_type', sa.String(50), nullable=False, index=True),
        sa.Column('total_count', sa.Integer(), nullable=False),
        sa.Column('embedded_count', sa.Integer(), nullable=False, default=0),
        sa.Column('failed_count', sa.Integer(), nullable=False, default=0),
        sa.Column('last_processed_id', sa.Integer(), nullable=True),
        sa.Column('status', sa.String(20), nullable=False, default='pending', index=True),  # pending, in_progress, completed, failed
        sa.Column('started_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.UniqueConstraint('entity_type', name='unique_entity_type_metadata'),
    )

    # Create semantic_search_cache table for caching semantic search results
    op.create_table(
        'semantic_search_cache',
        sa.Column('id', sa.Integer(), nullable=False, primary_key=True, index=True),
        sa.Column('query_hash', sa.String(64), nullable=False, index=True),  # SHA256 of query text
        sa.Column('query_text', sa.Text(), nullable=False),
        sa.Column('search_type', sa.String(20), nullable=False, default='semantic'),  # semantic, hybrid, keyword
        sa.Column('results_count', sa.Integer(), nullable=False),
        sa.Column('results_json', sa.JSON(), nullable=False),  # Cached results
        sa.Column('search_time_ms', sa.Float(), nullable=False),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=False, index=True),
        sa.Column('hit_count', sa.Integer(), nullable=False, default=0),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.UniqueConstraint('query_hash', 'search_type', name='unique_search_query_cache'),
    )

    # Create vector index for fast similarity search
    # Note: GiST index is efficient for vector similarity search with pgvector
    op.execute(
        '''
        CREATE INDEX idx_text_embeddings_vector_ivfflat
        ON text_embeddings USING ivfflat (embedding vector_cosine_ops)
        WITH (lists = 100)
        WHERE is_generated = true
        '''
    )

    # Add column to catalog_items to track embedding status
    op.add_column(
        'catalog_items',
        sa.Column('has_embedding', sa.Boolean(), nullable=False, server_default=sa.false(), index=True)
    )
    op.add_column(
        'catalog_items',
        sa.Column('embedding_generated_at', sa.DateTime(timezone=True), nullable=True)
    )


def downgrade() -> None:
    # Remove columns from catalog_items
    op.drop_column('catalog_items', 'embedding_generated_at')
    op.drop_column('catalog_items', 'has_embedding')

    # Drop tables in reverse order
    op.drop_table('semantic_search_cache')
    op.drop_table('embedding_metadata')
    op.drop_table('text_embeddings')

    # Note: We don't drop the pgvector extension as it might be used elsewhere
