"""
add_rfid_integration

Revision ID: add_rfid_integration
Revises: add_event_reviews
Create Date: 2026-01-29
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'add_rfid_integration'
down_revision: Union[str, None] = 'add_event_reviews'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create rfid_readers table
    op.create_table(
        'rfid_readers',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(100), nullable=False),
        sa.Column('serial_number', sa.String(100), nullable=False),
        sa.Column('location', sa.String(200), nullable=True),
        sa.Column('reader_type', sa.String(50), nullable=False),
        sa.Column('protocol', sa.String(50), nullable=False, server_default='sip2'),
        sa.Column('ip_address', sa.String(45), nullable=True),
        sa.Column('port', sa.Integer(), nullable=True),
        sa.Column('connection_string', sa.Text(), nullable=True),
        sa.Column('username', sa.String(100), nullable=True),
        sa.Column('password', sa.String(255), nullable=True),
        sa.Column('status', sa.String(50), nullable=False, server_default='offline'),
        sa.Column('last_heartbeat', sa.DateTime(timezone=True), nullable=True),
        sa.Column('last_error', sa.Text(), nullable=True),
        sa.Column('antenna_count', sa.Integer(), nullable=True, server_default='1'),
        sa.Column('power_level', sa.Float(), nullable=True),
        sa.Column('read_interval_ms', sa.Integer(), nullable=True, server_default='100'),
        sa.Column('config_metadata', postgresql.JSONB(astext_type=sa.Text()), nullable=True, server_default='{}'),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('serial_number', name='uq_rfid_readers_serial_number')
    )
    op.create_index('ix_rfid_readers_id', 'rfid_readers', ['id'])
    op.create_index('ix_rfid_readers_status', 'rfid_readers', ['status'])
    op.create_index('ix_rfid_readers_reader_type', 'rfid_readers', ['reader_type'])

    # Create rfid_tags table
    op.create_table(
        'rfid_tags',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('tag_id', sa.String(64), nullable=False),
        sa.Column('item_barcode', sa.String(50), nullable=False),
        sa.Column('security_bit', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('afi_byte', sa.String(4), nullable=True),
        sa.Column('eas_enabled', sa.Boolean(), nullable=True, server_default='true'),
        sa.Column('tag_type', sa.String(50), nullable=True),
        sa.Column('memory_size', sa.Integer(), nullable=True),
        sa.Column('manufacturer', sa.String(100), nullable=True),
        sa.Column('programmed_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('programmed_by_id', sa.Integer(), nullable=True),
        sa.Column('programmed_by_reader_id', sa.Integer(), nullable=True),
        sa.Column('last_read_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('read_count', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('tag_data', postgresql.JSONB(astext_type=sa.Text()), nullable=True, server_default='{}'),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('deactivated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('deactivation_reason', sa.String(255), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('tag_id', name='uq_rfid_tag_id'),
        sa.ForeignKeyConstraint(['item_barcode'], ['item_copies.barcode'], name='fk_rfid_tags_item_barcode'),
        sa.ForeignKeyConstraint(['programmed_by_id'], ['users.id'], name='fk_rfid_tags_programmed_by'),
        sa.ForeignKeyConstraint(['programmed_by_reader_id'], ['rfid_readers.id'], name='fk_rfid_tags_programmed_by_reader')
    )
    op.create_index('ix_rfid_tags_id', 'rfid_tags', ['id'])
    op.create_index('ix_rfid_tags_tag_id', 'rfid_tags', ['tag_id'], unique=True)
    op.create_index('ix_rfid_tags_item_barcode', 'rfid_tags', ['item_barcode'])
    op.create_index('ix_rfid_tags_security_bit', 'rfid_tags', ['security_bit'])

    # Create rfid_sessions table
    op.create_table(
        'rfid_sessions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('session_type', sa.String(50), nullable=False),
        sa.Column('reader_id', sa.Integer(), nullable=False),
        sa.Column('operator_id', sa.Integer(), nullable=False),
        sa.Column('patron_id', sa.Integer(), nullable=True),
        sa.Column('inventory_audit_id', sa.Integer(), nullable=True),
        sa.Column('target_location', sa.String(100), nullable=True),
        sa.Column('started_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('ended_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('tags_scanned', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('tags_processed', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('tags_failed', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('session_metadata', postgresql.JSONB(astext_type=sa.Text()), nullable=True, server_default='{}'),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['reader_id'], ['rfid_readers.id'], name='fk_rfid_sessions_reader'),
        sa.ForeignKeyConstraint(['operator_id'], ['users.id'], name='fk_rfid_sessions_operator'),
        sa.ForeignKeyConstraint(['patron_id'], ['users.id'], name='fk_rfid_sessions_patron'),
        sa.ForeignKeyConstraint(['inventory_audit_id'], ['inventory_audits.id'], name='fk_rfid_sessions_audit')
    )
    op.create_index('ix_rfid_sessions_id', 'rfid_sessions', ['id'])
    op.create_index('ix_rfid_sessions_reader_id', 'rfid_sessions', ['reader_id'])
    op.create_index('ix_rfid_sessions_reader_started', 'rfid_sessions', ['reader_id', 'started_at'])
    op.create_index('ix_rfid_sessions_type_status', 'rfid_sessions', ['session_type', 'is_active'])

    # Create rfid_scans table
    op.create_table(
        'rfid_scans',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('session_id', sa.Integer(), nullable=False),
        sa.Column('tag_id', sa.String(64), nullable=False),
        sa.Column('rfid_tag_id', sa.Integer(), nullable=True),
        sa.Column('item_barcode', sa.String(50), nullable=True),
        sa.Column('item_title', sa.String(500), nullable=True),
        sa.Column('processed', sa.Boolean(), nullable=True, server_default='false'),
        sa.Column('process_result', sa.String(50), nullable=True),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('signal_strength', sa.Float(), nullable=True),
        sa.Column('antenna_id', sa.Integer(), nullable=True),
        sa.Column('found_at_location', sa.String(100), nullable=True),
        sa.Column('expected_location', sa.String(100), nullable=True),
        sa.Column('is_misplaced', sa.Boolean(), nullable=True, server_default='false'),
        sa.Column('scanned_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('processed_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['session_id'], ['rfid_sessions.id'], ondelete='CASCADE', name='fk_rfid_scans_session'),
        sa.ForeignKeyConstraint(['rfid_tag_id'], ['rfid_tags.id'], name='fk_rfid_scans_tag')
    )
    op.create_index('ix_rfid_scans_id', 'rfid_scans', ['id'])
    op.create_index('ix_rfid_scans_session_id', 'rfid_scans', ['session_id'])
    op.create_index('ix_rfid_scans_session_scanned', 'rfid_scans', ['session_id', 'scanned_at'])
    op.create_index('ix_rfid_scans_tag_id', 'rfid_scans', ['tag_id'])

    # Create security_alerts table
    op.create_table(
        'security_alerts',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('reader_id', sa.Integer(), nullable=False),
        sa.Column('alert_type', sa.String(50), nullable=False),
        sa.Column('tag_id', sa.String(64), nullable=True),
        sa.Column('item_barcode', sa.String(50), nullable=True),
        sa.Column('item_title', sa.String(500), nullable=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('signal_strength', sa.Float(), nullable=True),
        sa.Column('photo_url', sa.Text(), nullable=True),
        sa.Column('is_resolved', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('resolved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('resolved_by_id', sa.Integer(), nullable=True),
        sa.Column('resolution_notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['reader_id'], ['rfid_readers.id'], name='fk_security_alerts_reader'),
        sa.ForeignKeyConstraint(['resolved_by_id'], ['users.id'], name='fk_security_alerts_resolved_by')
    )
    op.create_index('ix_security_alerts_id', 'security_alerts', ['id'])
    op.create_index('ix_security_alerts_reader_id', 'security_alerts', ['reader_id'])
    op.create_index('ix_security_alerts_reader_created', 'security_alerts', ['reader_id', 'created_at'])
    op.create_index('ix_security_alerts_resolved', 'security_alerts', ['is_resolved'])


def downgrade() -> None:
    # Drop security_alerts
    op.drop_index('ix_security_alerts_resolved', 'security_alerts')
    op.drop_index('ix_security_alerts_reader_created', 'security_alerts')
    op.drop_index('ix_security_alerts_reader_id', 'security_alerts')
    op.drop_index('ix_security_alerts_id', 'security_alerts')
    op.drop_table('security_alerts')

    # Drop rfid_scans
    op.drop_index('ix_rfid_scans_tag_id', 'rfid_scans')
    op.drop_index('ix_rfid_scans_session_scanned', 'rfid_scans')
    op.drop_index('ix_rfid_scans_session_id', 'rfid_scans')
    op.drop_index('ix_rfid_scans_id', 'rfid_scans')
    op.drop_table('rfid_scans')

    # Drop rfid_sessions
    op.drop_index('ix_rfid_sessions_type_status', 'rfid_sessions')
    op.drop_index('ix_rfid_sessions_reader_started', 'rfid_sessions')
    op.drop_index('ix_rfid_sessions_reader_id', 'rfid_sessions')
    op.drop_index('ix_rfid_sessions_id', 'rfid_sessions')
    op.drop_table('rfid_sessions')

    # Drop rfid_tags
    op.drop_index('ix_rfid_tags_security_bit', 'rfid_tags')
    op.drop_index('ix_rfid_tags_item_barcode', 'rfid_tags')
    op.drop_index('ix_rfid_tags_tag_id', 'rfid_tags')
    op.drop_index('ix_rfid_tags_id', 'rfid_tags')
    op.drop_table('rfid_tags')

    # Drop rfid_readers
    op.drop_index('ix_rfid_readers_reader_type', 'rfid_readers')
    op.drop_index('ix_rfid_readers_status', 'rfid_readers')
    op.drop_index('ix_rfid_readers_id', 'rfid_readers')
    op.drop_table('rfid_readers')
