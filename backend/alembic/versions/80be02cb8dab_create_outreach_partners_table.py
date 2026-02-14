"""create_outreach_partners_table

Revision ID: 80be02cb8dab
Revises: 002_create_critical_tables
Create Date: 2026-02-14 19:26:28.270955

This migration creates the outreach_partners table for school and community partnerships.
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = '80be02cb8dab'
down_revision: Union[str, None] = '002_create_critical_tables'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create outreach_partners table."""
    
    op.create_table(
        'outreach_partners',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('partner_name', sa.String(200), nullable=False),
        sa.Column('partner_type', sa.Enum('school', 'daycare', 'community_center', 
                                         'senior_center', 'nonprofit', 'business', 'other',
                                         name='partnertype'),
                 nullable=False),
        sa.Column('contact_name', sa.String(150), nullable=True),
        sa.Column('contact_email', sa.String(150), nullable=True),
        sa.Column('contact_phone', sa.String(20), nullable=True),
        sa.Column('address', sa.Text(), nullable=True),
        sa.Column('primary_liaison_id', sa.Integer(), nullable=True),
        sa.Column('partnership_start_date', sa.Date(), nullable=True),
        sa.Column('partnership_status', sa.Enum('active', 'inactive', 'pending', 'ended',
                                               name='partnershipstatus'),
                 nullable=False, server_default='active'),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('services_provided', sa.JSON(), nullable=False, server_default='[]'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['primary_liaison_id'], ['users.id'], ondelete='SET NULL'),
        sa.Index('ix_outreach_partners_partner_name', 'partner_name'),
        sa.Index('ix_outreach_partners_partner_type', 'partner_type'),
        sa.Index('ix_outreach_partners_partnership_status', 'partnership_status'),
        sa.Index('ix_outreach_partners_primary_liaison_id', 'primary_liaison_id'),
    )


def downgrade() -> None:
    """Drop outreach_partners table."""
    op.drop_table('outreach_partners')
    op.execute('DROP TYPE IF EXISTS partnertype CASCADE')
    op.execute('DROP TYPE IF EXISTS partnershipstatus CASCADE')
