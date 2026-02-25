"""
Add timestamps to staff knowledge base tables

Revision ID: 015_add_knowledge_base_timestamps
Revises: merge_all_heads_20260221
Create Date: 2026-02-25
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = '015_add_knowledge_base_timestamps'
down_revision: Union[str, None] = 'merge_all_heads_20260221'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ArticleVersion - add created_at
    op.add_column('article_versions', sa.Column(
        'created_at', sa.DateTime(timezone=True),
        server_default=sa.func.now(), nullable=False
    ))

    # DecisionTree - add created_at, updated_at
    op.add_column('decision_trees', sa.Column(
        'created_at', sa.DateTime(timezone=True),
        server_default=sa.func.now(), nullable=False
    ))
    op.add_column('decision_trees', sa.Column(
        'updated_at', sa.DateTime(timezone=True),
        server_default=sa.func.now(), nullable=False
    ))

    # VideoTutorial - add created_at, updated_at
    op.add_column('video_tutorials', sa.Column(
        'created_at', sa.DateTime(timezone=True),
        server_default=sa.func.now(), nullable=False
    ))
    op.add_column('video_tutorials', sa.Column(
        'updated_at', sa.DateTime(timezone=True),
        server_default=sa.func.now(), nullable=False
    ))

    # OnboardingChecklist - add created_at, updated_at
    op.add_column('onboarding_checklists', sa.Column(
        'created_at', sa.DateTime(timezone=True),
        server_default=sa.func.now(), nullable=False
    ))
    op.add_column('onboarding_checklists', sa.Column(
        'updated_at', sa.DateTime(timezone=True),
        server_default=sa.func.now(), nullable=False
    ))

    # StaffQA - add created_at
    op.add_column('staff_qa', sa.Column(
        'created_at', sa.DateTime(timezone=True),
        server_default=sa.func.now(), nullable=False
    ))

    # ArticleBookmark - add created_at
    op.add_column('article_bookmarks', sa.Column(
        'created_at', sa.DateTime(timezone=True),
        server_default=sa.func.now(), nullable=False
    ))

    # KnowledgeContentFlag - add created_at
    op.add_column('knowledge_content_flags', sa.Column(
        'created_at', sa.DateTime(timezone=True),
        server_default=sa.func.now(), nullable=False
    ))


def downgrade() -> None:
    op.drop_column('knowledge_content_flags', 'created_at')
    op.drop_column('article_bookmarks', 'created_at')
    op.drop_column('staff_qa', 'created_at')
    op.drop_column('onboarding_checklists', 'updated_at')
    op.drop_column('onboarding_checklists', 'created_at')
    op.drop_column('video_tutorials', 'updated_at')
    op.drop_column('video_tutorials', 'created_at')
    op.drop_column('decision_trees', 'updated_at')
    op.drop_column('decision_trees', 'created_at')
    op.drop_column('article_versions', 'created_at')
