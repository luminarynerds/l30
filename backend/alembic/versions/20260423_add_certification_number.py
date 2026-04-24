"""add certification_number to reading_ambassador_certifications

Revision ID: f5g6h7i8j9k0
Revises: e4f5g6h7i8j9
Create Date: 2026-04-24T00:44:14.662041

"""
from alembic import op
import sqlalchemy as sa

revision = "f5g6h7i8j9k0"
down_revision = "e4f5g6h7i8j9"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "reading_ambassador_certifications",
        sa.Column("certification_number", sa.String(50), nullable=True),
    )
    op.create_index(
        "ix_reading_ambassador_certifications_certification_number",
        "reading_ambassador_certifications",
        ["certification_number"],
        unique=True,
    )


def downgrade() -> None:
    op.drop_index(
        "ix_reading_ambassador_certifications_certification_number",
        table_name="reading_ambassador_certifications",
    )
    op.drop_column("reading_ambassador_certifications", "certification_number")
