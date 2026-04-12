"""add created_at and updated_at to makerspace_certifications

Aligns table with TimestampMixin used by the model.

Revision ID: i9k1m3o5q7s9
Revises: h8j0l2n4p6r8
Create Date: 2026-04-12 20:00:00.000000+00:00
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy import func

revision = "i9k1m3o5q7s9"
down_revision = "h8j0l2n4p6r8"
branch_labels = None
depends_on = None

def upgrade() -> None:
    # Add as nullable first, backfill, then set NOT NULL
    op.add_column("makerspace_certifications",
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=func.now(), nullable=True))
    op.add_column("makerspace_certifications",
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=func.now(), nullable=True))
    # Backfill existing rows
    op.execute("UPDATE makerspace_certifications SET created_at = now(), updated_at = now() WHERE created_at IS NULL")
    # Set NOT NULL
    op.alter_column("makerspace_certifications", "created_at", nullable=False)
    op.alter_column("makerspace_certifications", "updated_at", nullable=False)

def downgrade() -> None:
    op.drop_column("makerspace_certifications", "updated_at")
    op.drop_column("makerspace_certifications", "created_at")
