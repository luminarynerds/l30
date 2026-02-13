"""Create core library system tables (library_systems, regions, branches).

This migration creates the foundational multi-branch architecture tables
that are referenced by 20+ models in the system. These tables must exist
before the ORM can properly initialize.

Revision ID: 005
Revises: 004_add_panic_alert_escalation_and_history
Create Date: 2026-02-13 15:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = '005'
down_revision = '004_add_panic_alert_escalation_and_history'
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Create library_systems, regions, and branches tables."""

    # Create library_systems table
    op.create_table(
        'library_systems',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=255), nullable=False),
        sa.Column('code', sa.String(length=50), nullable=True, unique=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('headquarters_address', sa.Text(), nullable=True),
        sa.Column('phone', sa.String(length=20), nullable=True),
        sa.Column('email', sa.String(length=255), nullable=True),
        sa.Column('website', sa.String(length=512), nullable=True),
        sa.Column('logo_url', sa.String(length=512), nullable=True),
        sa.Column('founding_year', sa.Integer(), nullable=True),
        sa.Column('service_area', sa.String(length=255), nullable=True),
        sa.Column('total_branches', sa.Integer(), nullable=True, server_default='1'),
        sa.Column('total_staff', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('total_collections', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('metadata', sa.JSON(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('code', name='uq_library_systems_code'),
    )
    op.create_index('ix_library_systems_name', 'library_systems', ['name'])
    op.create_index('ix_library_systems_code', 'library_systems', ['code'])
    op.create_index('ix_library_systems_is_active', 'library_systems', ['is_active'])

    # Create regions table
    op.create_table(
        'regions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('library_system_id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=255), nullable=False),
        sa.Column('code', sa.String(length=50), nullable=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('geographic_area', sa.String(length=255), nullable=True),
        sa.Column('population_served', sa.Integer(), nullable=True),
        sa.Column('num_branches', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('headquarters_branch_id', sa.Integer(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('metadata', sa.JSON(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(
            ['library_system_id'],
            ['library_systems.id'],
            name='fk_regions_library_system_id',
            ondelete='CASCADE'
        ),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('library_system_id', 'code', name='uq_regions_system_code'),
    )
    op.create_index('ix_regions_library_system_id', 'regions', ['library_system_id'])
    op.create_index('ix_regions_name', 'regions', ['name'])
    op.create_index('ix_regions_is_active', 'regions', ['is_active'])

    # Create branches table
    op.create_table(
        'branches',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('library_system_id', sa.Integer(), nullable=False),
        sa.Column('region_id', sa.Integer(), nullable=True),
        sa.Column('name', sa.String(length=255), nullable=False),
        sa.Column('code', sa.String(length=50), nullable=True),
        sa.Column('branch_type', sa.String(length=50), nullable=False, server_default='branch'),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='active'),
        sa.Column('address', sa.Text(), nullable=True),
        sa.Column('city', sa.String(length=100), nullable=True),
        sa.Column('state_province', sa.String(length=50), nullable=True),
        sa.Column('postal_code', sa.String(length=20), nullable=True),
        sa.Column('country', sa.String(length=100), nullable=True),
        sa.Column('latitude', sa.Numeric(precision=10, scale=7), nullable=True),
        sa.Column('longitude', sa.Numeric(precision=10, scale=7), nullable=True),
        sa.Column('phone', sa.String(length=20), nullable=True),
        sa.Column('email', sa.String(length=255), nullable=True),
        sa.Column('website', sa.String(length=512), nullable=True),
        sa.Column('hours_of_operation', sa.JSON(), nullable=True),
        sa.Column('total_seats', sa.Integer(), nullable=True),
        sa.Column('parking_spaces', sa.Integer(), nullable=True),
        sa.Column('square_footage', sa.Integer(), nullable=True),
        sa.Column('opened_date', sa.Date(), nullable=True),
        sa.Column('closed_date', sa.Date(), nullable=True),
        sa.Column('manager_id', sa.Integer(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('metadata', sa.JSON(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(
            ['library_system_id'],
            ['library_systems.id'],
            name='fk_branches_library_system_id',
            ondelete='CASCADE'
        ),
        sa.ForeignKeyConstraint(
            ['region_id'],
            ['regions.id'],
            name='fk_branches_region_id',
            ondelete='SET NULL'
        ),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('library_system_id', 'code', name='uq_branches_system_code'),
    )
    op.create_index('ix_branches_library_system_id', 'branches', ['library_system_id'])
    op.create_index('ix_branches_region_id', 'branches', ['region_id'])
    op.create_index('ix_branches_name', 'branches', ['name'])
    op.create_index('ix_branches_code', 'branches', ['code'])
    op.create_index('ix_branches_status', 'branches', ['status'])
    op.create_index('ix_branches_is_active', 'branches', ['is_active'])
    op.create_index('ix_branches_branch_type', 'branches', ['branch_type'])


def downgrade() -> None:
    """Drop library system tables."""

    # Drop branches table first (has foreign keys to other tables)
    op.drop_index('ix_branches_branch_type', 'branches')
    op.drop_index('ix_branches_is_active', 'branches')
    op.drop_index('ix_branches_status', 'branches')
    op.drop_index('ix_branches_code', 'branches')
    op.drop_index('ix_branches_name', 'branches')
    op.drop_index('ix_branches_region_id', 'branches')
    op.drop_index('ix_branches_library_system_id', 'branches')
    op.drop_table('branches')

    # Drop regions table
    op.drop_index('ix_regions_is_active', 'regions')
    op.drop_index('ix_regions_name', 'regions')
    op.drop_index('ix_regions_library_system_id', 'regions')
    op.drop_table('regions')

    # Drop library_systems table
    op.drop_index('ix_library_systems_is_active', 'library_systems')
    op.drop_index('ix_library_systems_code', 'library_systems')
    op.drop_index('ix_library_systems_name', 'library_systems')
    op.drop_table('library_systems')
