"""Add library agents tables.

Revision ID: add_library_agents
Revises:
Create Date: 2026-01-28

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'add_library_agents'
down_revision = 'a1b2c3d4e5f6'  # add_performance_indexes_circulation_fines
branch_labels = None
depends_on = None


def upgrade():
    # Create library_agents table
    op.create_table(
        'library_agents',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=100), nullable=False),
        sa.Column('nickname', sa.String(length=100), nullable=True),
        sa.Column('role', sa.String(length=200), nullable=False),
        sa.Column('department', sa.String(length=50), nullable=False),
        sa.Column('bio', sa.Text(), nullable=False),
        sa.Column('personality', sa.String(length=50), nullable=True, server_default='friendly'),
        sa.Column('tone', sa.String(length=50), nullable=True),
        sa.Column('specialties', postgresql.JSONB(astext_type=sa.Text()), nullable=True, server_default='[]'),
        sa.Column('can_help_with', postgresql.JSONB(astext_type=sa.Text()), nullable=True, server_default='[]'),
        sa.Column('typical_responses', postgresql.JSONB(astext_type=sa.Text()), nullable=True, server_default='{}'),
        sa.Column('avatar_color', sa.String(length=50), nullable=True),
        sa.Column('initials', sa.String(length=5), nullable=True),
        sa.Column('emoji', sa.String(length=10), nullable=True),
        sa.Column('system_prompt', sa.Text(), nullable=False),
        sa.Column('greeting_message', sa.Text(), nullable=True),
        sa.Column('out_of_scope_message', sa.Text(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=True, server_default='true'),
        sa.Column('available_hours', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('email', sa.String(length=255), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('name')
    )
    op.create_index(op.f('ix_library_agents_id'), 'library_agents', ['id'], unique=False)

    # Create agent_conversations table
    op.create_table(
        'agent_conversations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('agent_id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=True),
        sa.Column('session_id', sa.String(length=100), nullable=False),
        sa.Column('user_message', sa.Text(), nullable=False),
        sa.Column('agent_response', sa.Text(), nullable=False),
        sa.Column('conversation_context', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('detected_intent', sa.String(length=100), nullable=True),
        sa.Column('helpful', sa.Boolean(), nullable=True),
        sa.Column('feedback_note', sa.Text(), nullable=True),
        sa.Column('response_time_ms', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.ForeignKeyConstraint(['agent_id'], ['library_agents.id'], ),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_agent_conversations_id'), 'agent_conversations', ['id'], unique=False)
    op.create_index(op.f('ix_agent_conversations_session_id'), 'agent_conversations', ['session_id'], unique=False)

    # Create agent_knowledge_base table
    op.create_table(
        'agent_knowledge_base',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('category', sa.String(length=100), nullable=False),
        sa.Column('question', sa.Text(), nullable=False),
        sa.Column('answer', sa.Text(), nullable=False),
        sa.Column('tags', postgresql.JSONB(astext_type=sa.Text()), nullable=True, server_default='[]'),
        sa.Column('applicable_to_agents', postgresql.JSONB(astext_type=sa.Text()), nullable=True, server_default='[]'),
        sa.Column('department', sa.String(length=50), nullable=True),
        sa.Column('is_frequently_asked', sa.Boolean(), nullable=True, server_default='false'),
        sa.Column('priority', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('source_url', sa.String(length=500), nullable=True),
        sa.Column('last_verified', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_agent_knowledge_base_id'), 'agent_knowledge_base', ['id'], unique=False)
    op.create_index(op.f('ix_agent_knowledge_base_category'), 'agent_knowledge_base', ['category'], unique=False)

    # Create agent_analytics table
    op.create_table(
        'agent_analytics',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('agent_id', sa.Integer(), nullable=False),
        sa.Column('date', sa.DateTime(timezone=True), nullable=False),
        sa.Column('total_conversations', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('unique_users', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('positive_feedback_count', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('negative_feedback_count', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('avg_response_time_ms', sa.Integer(), nullable=True),
        sa.Column('top_intents', postgresql.JSONB(astext_type=sa.Text()), nullable=True, server_default='{}'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.ForeignKeyConstraint(['agent_id'], ['library_agents.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_agent_analytics_id'), 'agent_analytics', ['id'], unique=False)
    op.create_index(op.f('ix_agent_analytics_date'), 'agent_analytics', ['date'], unique=False)


def downgrade():
    op.drop_index(op.f('ix_agent_analytics_date'), table_name='agent_analytics')
    op.drop_index(op.f('ix_agent_analytics_id'), table_name='agent_analytics')
    op.drop_table('agent_analytics')
    op.drop_index(op.f('ix_agent_knowledge_base_category'), table_name='agent_knowledge_base')
    op.drop_index(op.f('ix_agent_knowledge_base_id'), table_name='agent_knowledge_base')
    op.drop_table('agent_knowledge_base')
    op.drop_index(op.f('ix_agent_conversations_session_id'), table_name='agent_conversations')
    op.drop_index(op.f('ix_agent_conversations_id'), table_name='agent_conversations')
    op.drop_table('agent_conversations')
    op.drop_index(op.f('ix_library_agents_id'), table_name='library_agents')
    op.drop_table('library_agents')
