"""Add collection alerts tables

Revision ID: col001
Revises: ps001
Create Date: 2026-02-04 00:00:00.000000

Collection management alerts for staff monitoring:
- Last available copy checkout alerts
- High-demand item hold warnings
- Non-circulating items (12+ months)
- Long hold queues
- Low inventory alerts by branch
"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'col001'
down_revision = 'ps001'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create alert_type enum
    alert_type_enum = sa.Enum(
        'last_copy_checkout',
        'high_demand_hold',
        'low_inventory',
        'non_circulating',
        'long_hold_queue',
        name='alert_type_enum',
        native_enum=False
    )
    alert_type_enum.create(op.get_bind(), checkfirst=True)

    # Create alert_severity enum
    alert_severity_enum = sa.Enum(
        'info',
        'warning',
        'critical',
        name='alert_severity_enum',
        native_enum=False
    )
    alert_severity_enum.create(op.get_bind(), checkfirst=True)

    # Create alert_status enum
    alert_status_enum = sa.Enum(
        'active',
        'dismissed',
        'resolved',
        name='alert_status_enum',
        native_enum=False
    )
    alert_status_enum.create(op.get_bind(), checkfirst=True)

    # Create collection_alerts table
    op.create_table(
        'collection_alerts',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('catalog_item_id', sa.Integer(), nullable=False),
        sa.Column('alert_type', sa.Enum('last_copy_checkout', 'high_demand_hold',
                                        'low_inventory', 'non_circulating', 'long_hold_queue',
                                        name='alert_type_enum', native_enum=False), nullable=False),
        sa.Column('severity', sa.Enum('info', 'warning', 'critical',
                                      name='alert_severity_enum', native_enum=False),
                  nullable=False, server_default='warning'),
        sa.Column('status', sa.Enum('active', 'dismissed', 'resolved',
                                    name='alert_status_enum', native_enum=False),
                  nullable=False, server_default='active'),
        sa.Column('context_data', sa.Text(), nullable=True),
        sa.Column('location', sa.String(100), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('dismissed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('resolved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('dismissed_by_id', sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(['catalog_item_id'], ['catalog_items.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['dismissed_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )

    # Create indexes for query performance
    op.create_index('ix_collection_alerts_catalog_item_id', 'collection_alerts', ['catalog_item_id'])
    op.create_index('ix_collection_alerts_alert_type', 'collection_alerts', ['alert_type'])
    op.create_index('ix_collection_alerts_status', 'collection_alerts', ['status'])
    op.create_index('ix_collection_alerts_location', 'collection_alerts', ['location'])
    op.create_index('ix_collection_alerts_created_at', 'collection_alerts', ['created_at'])


def downgrade() -> None:
    # Drop indexes
    op.drop_index('ix_collection_alerts_created_at', table_name='collection_alerts')
    op.drop_index('ix_collection_alerts_location', table_name='collection_alerts')
    op.drop_index('ix_collection_alerts_status', table_name='collection_alerts')
    op.drop_index('ix_collection_alerts_alert_type', table_name='collection_alerts')
    op.drop_index('ix_collection_alerts_catalog_item_id', table_name='collection_alerts')

    # Drop table
    op.drop_table('collection_alerts')

    # Drop enums
    op.execute('DROP TYPE IF EXISTS alert_type_enum')
    op.execute('DROP TYPE IF EXISTS alert_severity_enum')
    op.execute('DROP TYPE IF EXISTS alert_status_enum')
