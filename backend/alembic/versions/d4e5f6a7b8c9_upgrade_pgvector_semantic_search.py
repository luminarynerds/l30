"""Upgrade pgvector semantic search with real Vector columns, author embeddings, hidden gems.

Revision ID: d4e5f6a7b8c9
Revises: cac407a9437b
Create Date: 2026-02-07 23:00:00.000000

"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = 'd4e5f6a7b8c9'
down_revision = 'cac407a9437b'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Ensure pgvector and pg_trgm extensions exist
    op.execute('CREATE EXTENSION IF NOT EXISTS vector')
    op.execute('CREATE EXTENSION IF NOT EXISTS pg_trgm')

    # === Upgrade text_embeddings table ===

    # Add source_collection column
    op.add_column(
        'text_embeddings',
        sa.Column('source_collection', sa.String(30), nullable=False, server_default='local')
    )
    op.create_index('ix_text_embeddings_source_collection', 'text_embeddings', ['source_collection'])

    # Convert embedding column from UUID to real pgvector vector(1536)
    # Drop old IVFFlat index first
    op.execute('DROP INDEX IF EXISTS idx_text_embeddings_vector_ivfflat')

    # Drop the old UUID column and add a real vector column
    op.drop_column('text_embeddings', 'embedding')
    op.execute('ALTER TABLE text_embeddings ADD COLUMN embedding vector(1536)')

    # Create HNSW index for fast ANN cosine search
    op.execute('''
        CREATE INDEX ix_text_embeddings_hnsw_cosine
        ON text_embeddings USING hnsw (embedding vector_cosine_ops)
        WITH (m = 16, ef_construction = 64)
    ''')

    # Composite indexes for filtered searches
    op.create_index(
        'ix_text_embeddings_type_source',
        'text_embeddings',
        ['entity_type', 'source_collection']
    )
    op.create_index(
        'ix_text_embeddings_generated',
        'text_embeddings',
        ['is_generated', 'entity_type']
    )

    # === Create author_embeddings table ===
    op.create_table(
        'author_embeddings',
        sa.Column('id', sa.Integer(), nullable=False, primary_key=True),
        sa.Column('author_name', sa.String(255), nullable=False),
        sa.Column('author_name_normalized', sa.String(255), nullable=False, unique=True),
        sa.Column('embedding_model', sa.String(100), nullable=False, server_default='text-embedding-3-small'),
        sa.Column('book_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('source_collections', sa.JSON(), nullable=True),
        sa.Column('genres', sa.JSON(), nullable=True),
        sa.Column('subjects', sa.JSON(), nullable=True),
        sa.Column('is_generated', sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column('generated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True)),
    )
    op.execute('ALTER TABLE author_embeddings ADD COLUMN embedding vector(1536)')
    op.create_index('ix_author_embeddings_author_name', 'author_embeddings', ['author_name'])
    op.create_index('ix_author_embeddings_normalized', 'author_embeddings', ['author_name_normalized'])
    op.create_index('ix_author_embeddings_generated', 'author_embeddings', ['is_generated'])
    op.execute('''
        CREATE INDEX ix_author_embeddings_hnsw_cosine
        ON author_embeddings USING hnsw (embedding vector_cosine_ops)
        WITH (m = 16, ef_construction = 64)
    ''')

    # === Create hidden_gem_scores table ===
    op.create_table(
        'hidden_gem_scores',
        sa.Column('id', sa.Integer(), nullable=False, primary_key=True),
        sa.Column('entity_type', sa.String(50), nullable=False),
        sa.Column('entity_id', sa.Integer(), nullable=False),
        sa.Column('source_collection', sa.String(30), nullable=False, server_default='local'),
        sa.Column('title', sa.String(500), nullable=False),
        sa.Column('author', sa.String(255), nullable=True),
        sa.Column('subjects', sa.JSON(), nullable=True),
        sa.Column('avg_similarity_to_popular', sa.Float(), nullable=False, server_default='0.0'),
        sa.Column('popularity_score', sa.Float(), nullable=False, server_default='0.0'),
        sa.Column('circulation_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('gem_score', sa.Float(), nullable=False, server_default='0.0'),
        sa.Column('last_calculated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.UniqueConstraint('entity_type', 'entity_id', name='unique_gem_entity'),
    )
    op.create_index('ix_hidden_gems_entity_type', 'hidden_gem_scores', ['entity_type'])
    op.create_index('ix_hidden_gems_entity_id', 'hidden_gem_scores', ['entity_id'])
    op.create_index('ix_hidden_gems_source', 'hidden_gem_scores', ['source_collection'])
    op.create_index('ix_hidden_gems_score', 'hidden_gem_scores', [sa.text('gem_score DESC')])
    op.create_index(
        'ix_hidden_gems_source_score',
        'hidden_gem_scores',
        ['source_collection', sa.text('gem_score DESC')]
    )

    # === Add trigram indexes on catalog_items for typo-tolerant autocomplete ===
    op.execute('''
        CREATE INDEX ix_catalog_items_title_trgm
        ON catalog_items USING gin (title gin_trgm_ops)
    ''')
    op.execute('''
        CREATE INDEX ix_catalog_items_author_trgm
        ON catalog_items USING gin (author gin_trgm_ops)
    ''')

    # Trigram index on gutenberg_books title for cross-collection autocomplete
    op.execute('''
        CREATE INDEX ix_gutenberg_books_title_trgm
        ON gutenberg_books USING gin (title gin_trgm_ops)
    ''')


def downgrade() -> None:
    # Drop trigram indexes
    op.execute('DROP INDEX IF EXISTS ix_gutenberg_books_title_trgm')
    op.execute('DROP INDEX IF EXISTS ix_catalog_items_author_trgm')
    op.execute('DROP INDEX IF EXISTS ix_catalog_items_title_trgm')

    # Drop hidden_gem_scores table
    op.drop_table('hidden_gem_scores')

    # Drop author_embeddings table
    op.execute('DROP INDEX IF EXISTS ix_author_embeddings_hnsw_cosine')
    op.drop_table('author_embeddings')

    # Revert text_embeddings changes
    op.execute('DROP INDEX IF EXISTS ix_text_embeddings_hnsw_cosine')
    op.drop_index('ix_text_embeddings_generated', table_name='text_embeddings')
    op.drop_index('ix_text_embeddings_type_source', table_name='text_embeddings')
    op.drop_index('ix_text_embeddings_source_collection', table_name='text_embeddings')

    # Revert embedding column back to UUID
    op.drop_column('text_embeddings', 'embedding')
    op.add_column('text_embeddings', sa.Column('embedding', sa.dialects.postgresql.UUID(as_uuid=False), nullable=True))
    op.drop_column('text_embeddings', 'source_collection')
