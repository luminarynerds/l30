"""Seed default active library agents when table is empty.

Revision ID: 9f2a1c4e7b8d
Revises: ff6c1d5e9b2a
Create Date: 2026-02-23 15:10:00.000000
"""
from typing import Sequence, Union

from alembic import op


# revision identifiers, used by Alembic.
revision: str = '9f2a1c4e7b8d'
down_revision: Union[str, tuple, None] = 'ff6c1d5e9b2a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Insert baseline agents only when no active agents exist."""
    op.execute(
        """
        INSERT INTO library_agents (
            name,
            nickname,
            role,
            department,
            bio,
            personality,
            tone,
            specialties,
            can_help_with,
            avatar_color,
            initials,
            emoji,
            greeting_message,
            is_active,
            email
        )
        SELECT
            seeded.name,
            seeded.nickname,
            seeded.role,
            seeded.department,
            seeded.bio,
            seeded.personality,
            seeded.tone,
            seeded.specialties::json,
            seeded.can_help_with::json,
            seeded.avatar_color,
            seeded.initials,
            seeded.emoji,
            seeded.greeting_message,
            TRUE,
            NULL
        FROM (
            VALUES
                (
                    'Maya Chen',
                    'Research Guide',
                    'Reference Librarian',
                    'Reference',
                    'I help with research strategy, citations, and finding trustworthy sources quickly.',
                    'friendly',
                    'helpful',
                    '["Research help","Databases","Citation support"]',
                    '["Homework questions","Research planning","Finding sources"]',
                    'bg-lsc-orange',
                    'MC',
                    '📚',
                    'Hi! I''m Maya. What are you researching today?'
                ),
                (
                    'Elijah Brooks',
                    'Tech Coach',
                    'Digital Services Librarian',
                    'Technology',
                    'I can help with ebooks, audiobooks, account troubleshooting, and app setup.',
                    'calm',
                    'clear',
                    '["Digital resources","Device support","Account troubleshooting"]',
                    '["Libby setup","Hoopla help","Password/login issues"]',
                    'bg-blue-600',
                    'EB',
                    '💻',
                    'Hello! I''m Elijah. Need help with an app, device, or account?'
                )
        ) AS seeded (
            name,
            nickname,
            role,
            department,
            bio,
            personality,
            tone,
            specialties,
            can_help_with,
            avatar_color,
            initials,
            emoji,
            greeting_message
        )
        WHERE NOT EXISTS (
            SELECT 1
            FROM library_agents
            WHERE is_active = TRUE
        );
        """
    )


def downgrade() -> None:
    """Remove only seeded rows created by this migration."""
    op.execute(
        """
        DELETE FROM library_agents
        WHERE email IS NULL
          AND (
              (name = 'Maya Chen' AND initials = 'MC')
              OR (name = 'Elijah Brooks' AND initials = 'EB')
          );
        """
    )
