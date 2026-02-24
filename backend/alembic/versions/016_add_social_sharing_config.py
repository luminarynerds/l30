"""
Add social_sharing_config table for admin-managed sharing settings.

Stores a single row of configuration that the admin page reads/writes
and the public ShareButton consumes via the sharing API.
"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '016_social_sharing_config'
down_revision = '015_add_ui_mode'
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Create social_sharing_config table and seed default row."""

    op.execute("""
        CREATE TABLE IF NOT EXISTS social_sharing_config (
            id SERIAL PRIMARY KEY,
            sharing_enabled BOOLEAN NOT NULL DEFAULT TRUE,
            share_buttons_enabled BOOLEAN NOT NULL DEFAULT TRUE,
            share_counts_enabled BOOLEAN NOT NULL DEFAULT TRUE,
            default_message_template TEXT,
            twitter_handle VARCHAR(100),
            facebook_app_id VARCHAR(100),
            linkedin_enabled BOOLEAN NOT NULL DEFAULT TRUE,
            pinterest_enabled BOOLEAN NOT NULL DEFAULT FALSE,
            email_enabled BOOLEAN NOT NULL DEFAULT TRUE,
            copy_link_enabled BOOLEAN NOT NULL DEFAULT TRUE,
            og_default_image VARCHAR(500),
            utm_tracking_enabled BOOLEAN NOT NULL DEFAULT FALSE,
            utm_source VARCHAR(200),
            utm_medium VARCHAR(200),
            updated_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
            created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
        )
    """)

    # Seed default config row only if table is empty
    op.execute("""
        INSERT INTO social_sharing_config (id)
        SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM social_sharing_config WHERE id = 1)
    """)


def downgrade() -> None:
    """Drop the social_sharing_config table."""

    op.execute("DROP TABLE IF EXISTS social_sharing_config")
