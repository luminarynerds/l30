"""Add staff knowledge base system

This migration adds the comprehensive staff knowledge base with:
1. staff_knowledge_articles - Searchable policies, procedures, how-tos
2. article_versions - Version history tracking for policies
3. decision_trees - Interactive decision trees for common situations
4. video_tutorials - Video training materials
5. onboarding_checklists - New staff onboarding tracking
6. staff_qa - Internal Q&A system
7. article_bookmarks - Staff bookmarks for frequently used articles
8. content_flags - Flagging outdated or incorrect content

Revision ID: skb001_add_staff_knowledge_base
Revises: v1_add_external_resources
Create Date: 2026-02-05 14:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'skb001_add_staff_knowledge_base'
down_revision = 'v1_add_external_resources'
branch_labels = None
depends_on = None


def upgrade():
    # Create staff_knowledge_articles table
    op.create_table(
        'staff_knowledge_articles',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(250), nullable=False),
        sa.Column('description', sa.String(500), nullable=True),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('content_type', sa.String(30), nullable=False),
        sa.Column('category', sa.String(100), nullable=False),
        sa.Column('subcategory', sa.String(100), nullable=True),
        sa.Column('tags', sa.String(500), nullable=True),
        sa.Column('is_published', sa.Boolean(), server_default=sa.true()),
        sa.Column('current_version', sa.Integer(), server_default='1'),
        sa.Column('created_by_id', sa.Integer(), nullable=False),
        sa.Column('updated_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('view_count', sa.Integer(), server_default='0'),
        sa.Column('bookmark_count', sa.Integer(), server_default='0'),
        sa.Column('helpful_count', sa.Integer(), server_default='0'),
        sa.Column('unhelpful_count', sa.Integer(), server_default='0'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='RESTRICT'),
        sa.ForeignKeyConstraint(['updated_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_staff_knowledge_articles_id', 'staff_knowledge_articles', ['id'])
    op.create_index('ix_staff_knowledge_articles_title', 'staff_knowledge_articles', ['title'])
    op.create_index('ix_staff_knowledge_articles_content_type', 'staff_knowledge_articles', ['content_type'])
    op.create_index('ix_staff_knowledge_articles_category', 'staff_knowledge_articles', ['category'])
    op.create_index('ix_article_search', 'staff_knowledge_articles', ['title', 'category'])

    # Create article_versions table
    op.create_table(
        'article_versions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('article_id', sa.Integer(), nullable=False),
        sa.Column('version_number', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(250), nullable=False),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('change_notes', sa.Text(), nullable=True),
        sa.Column('changed_by_id', sa.Integer(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['article_id'], ['staff_knowledge_articles.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['changed_by_id'], ['users.id'], ondelete='RESTRICT'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_article_versions_article_id', 'article_versions', ['article_id'])

    # Create decision_trees table
    op.create_table(
        'decision_trees',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(250), nullable=False),
        sa.Column('description', sa.String(500), nullable=True),
        sa.Column('category', sa.String(100), nullable=False),
        sa.Column('tree_data', postgresql.JSONB(), nullable=False),
        sa.Column('is_published', sa.Boolean(), server_default=sa.true()),
        sa.Column('created_by_id', sa.Integer(), nullable=False),
        sa.Column('updated_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('view_count', sa.Integer(), server_default='0'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='RESTRICT'),
        sa.ForeignKeyConstraint(['updated_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_decision_trees_id', 'decision_trees', ['id'])
    op.create_index('ix_decision_trees_title', 'decision_trees', ['title'])
    op.create_index('ix_decision_trees_category', 'decision_trees', ['category'])

    # Create video_tutorials table
    op.create_table(
        'video_tutorials',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(250), nullable=False),
        sa.Column('description', sa.String(500), nullable=True),
        sa.Column('category', sa.String(100), nullable=False),
        sa.Column('video_url', sa.String(500), nullable=False),
        sa.Column('thumbnail_url', sa.String(500), nullable=True),
        sa.Column('duration_seconds', sa.Integer(), nullable=True),
        sa.Column('transcript', sa.Text(), nullable=True),
        sa.Column('related_article_ids', postgresql.JSONB(), server_default='[]'),
        sa.Column('is_published', sa.Boolean(), server_default=sa.true()),
        sa.Column('created_by_id', sa.Integer(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('view_count', sa.Integer(), server_default='0'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='RESTRICT'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_video_tutorials_id', 'video_tutorials', ['id'])
    op.create_index('ix_video_tutorials_title', 'video_tutorials', ['title'])
    op.create_index('ix_video_tutorials_category', 'video_tutorials', ['category'])

    # Create onboarding_checklists table
    op.create_table(
        'onboarding_checklists',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(250), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('checklist_items', postgresql.JSONB(), nullable=False),
        sa.Column('is_completed', sa.Boolean(), server_default=sa.false()),
        sa.Column('start_date', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('completed_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('assigned_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['assigned_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_onboarding_checklists_user_id', 'onboarding_checklists', ['user_id'])

    # Create staff_qa table
    op.create_table(
        'staff_qa',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('question', sa.Text(), nullable=False),
        sa.Column('category', sa.String(100), nullable=False),
        sa.Column('tags', sa.String(500), nullable=True),
        sa.Column('asked_by_id', sa.Integer(), nullable=False),
        sa.Column('related_article_id', sa.Integer(), nullable=True),
        sa.Column('is_answered', sa.Boolean(), server_default=sa.false()),
        sa.Column('is_closed', sa.Boolean(), server_default=sa.false()),
        sa.Column('answer', sa.Text(), nullable=True),
        sa.Column('answered_by_id', sa.Integer(), nullable=True),
        sa.Column('answer_upvotes', sa.Integer(), server_default='0'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('answered_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['asked_by_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['answered_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['related_article_id'], ['staff_knowledge_articles.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_staff_qa_asked_by_id', 'staff_qa', ['asked_by_id'])
    op.create_index('ix_staff_qa_category', 'staff_qa', ['category'])

    # Create article_bookmarks table
    op.create_table(
        'article_bookmarks',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('article_id', sa.Integer(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['article_id'], ['staff_knowledge_articles.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('user_id', 'article_id', name='uq_article_bookmark')
    )
    op.create_index('ix_article_bookmarks_user_id', 'article_bookmarks', ['user_id'])
    op.create_index('ix_article_bookmarks_article_id', 'article_bookmarks', ['article_id'])
    op.create_index('ix_bookmark_user_article', 'article_bookmarks', ['user_id', 'article_id'])

    # Create content_flags table
    op.create_table(
        'content_flags',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('article_id', sa.Integer(), nullable=False),
        sa.Column('reason', sa.String(100), nullable=False),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('status', sa.String(20), server_default='pending'),
        sa.Column('flagged_by_id', sa.Integer(), nullable=False),
        sa.Column('reviewed_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('reviewed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('reviewer_notes', sa.Text(), nullable=True),
        sa.ForeignKeyConstraint(['article_id'], ['staff_knowledge_articles.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['flagged_by_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['reviewed_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_content_flags_article_id', 'content_flags', ['article_id'])
    op.create_index('ix_content_flags_flagged_by_id', 'content_flags', ['flagged_by_id'])
    op.create_index('ix_flag_article_status', 'content_flags', ['article_id', 'status'])


def downgrade():
    # Drop content_flags table
    op.drop_index('ix_flag_article_status', table_name='content_flags')
    op.drop_index('ix_content_flags_flagged_by_id', table_name='content_flags')
    op.drop_index('ix_content_flags_article_id', table_name='content_flags')
    op.drop_table('content_flags')

    # Drop article_bookmarks table
    op.drop_index('ix_bookmark_user_article', table_name='article_bookmarks')
    op.drop_index('ix_article_bookmarks_article_id', table_name='article_bookmarks')
    op.drop_index('ix_article_bookmarks_user_id', table_name='article_bookmarks')
    op.drop_table('article_bookmarks')

    # Drop staff_qa table
    op.drop_index('ix_staff_qa_category', table_name='staff_qa')
    op.drop_index('ix_staff_qa_asked_by_id', table_name='staff_qa')
    op.drop_table('staff_qa')

    # Drop onboarding_checklists table
    op.drop_index('ix_onboarding_checklists_user_id', table_name='onboarding_checklists')
    op.drop_table('onboarding_checklists')

    # Drop video_tutorials table
    op.drop_index('ix_video_tutorials_category', table_name='video_tutorials')
    op.drop_index('ix_video_tutorials_title', table_name='video_tutorials')
    op.drop_index('ix_video_tutorials_id', table_name='video_tutorials')
    op.drop_table('video_tutorials')

    # Drop decision_trees table
    op.drop_index('ix_decision_trees_category', table_name='decision_trees')
    op.drop_index('ix_decision_trees_title', table_name='decision_trees')
    op.drop_index('ix_decision_trees_id', table_name='decision_trees')
    op.drop_table('decision_trees')

    # Drop article_versions table
    op.drop_index('ix_article_versions_article_id', table_name='article_versions')
    op.drop_table('article_versions')

    # Drop staff_knowledge_articles table
    op.drop_index('ix_article_search', table_name='staff_knowledge_articles')
    op.drop_index('ix_staff_knowledge_articles_category', table_name='staff_knowledge_articles')
    op.drop_index('ix_staff_knowledge_articles_content_type', table_name='staff_knowledge_articles')
    op.drop_index('ix_staff_knowledge_articles_title', table_name='staff_knowledge_articles')
    op.drop_index('ix_staff_knowledge_articles_id', table_name='staff_knowledge_articles')
    op.drop_table('staff_knowledge_articles')
