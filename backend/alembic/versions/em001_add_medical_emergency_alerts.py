"""Add medical emergency alerts and related tables

Revision ID: em001
Revises: col001
Create Date: 2026-02-05 00:00:00.000000

Medical emergency alert system for staff response:
- Medical emergency alerts with severity tracking
- Staff medical training certifications (CPR, First Aid, AED)
- Patron medical information (allergies, conditions, emergency contacts)
- AED (Automated External Defibrillator) locations
- First aid kit storage locations
"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'em001'
down_revision = 'col001'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create emergency alert type enum
    emergency_type_enum = sa.Enum(
        'medical_emergency',
        'cardiac_event',
        'respiratory_distress',
        'severe_injury',
        'allergic_reaction',
        'unconscious_unresponsive',
        'acute_mental_health',
        name='emergency_type_enum',
        native_enum=False
    )
    emergency_type_enum.create(op.get_bind(), checkfirst=True)

    # Create emergency severity enum
    emergency_severity_enum = sa.Enum(
        'life_threatening',
        'urgent',
        'serious',
        name='emergency_severity_enum',
        native_enum=False
    )
    emergency_severity_enum.create(op.get_bind(), checkfirst=True)

    # Create emergency status enum
    emergency_status_enum = sa.Enum(
        'active',
        'emergency_services_called',
        'staff_responding',
        'stabilized',
        'transferred',
        'resolved',
        'cancelled',
        name='emergency_status_enum',
        native_enum=False
    )
    emergency_status_enum.create(op.get_bind(), checkfirst=True)

    # Create medical_emergency_alerts table
    op.create_table(
        'medical_emergency_alerts',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('patron_id', sa.Integer(), nullable=True),
        sa.Column('location', sa.String(200), nullable=False),
        sa.Column('branch_id', sa.Integer(), nullable=True),
        sa.Column('emergency_type', sa.Enum('medical_emergency', 'cardiac_event', 'respiratory_distress',
                                           'severe_injury', 'allergic_reaction', 'unconscious_unresponsive',
                                           'acute_mental_health', name='emergency_type_enum', native_enum=False),
                  nullable=False),
        sa.Column('severity', sa.Enum('life_threatening', 'urgent', 'serious',
                                     name='emergency_severity_enum', native_enum=False),
                  nullable=False, server_default='urgent'),
        sa.Column('status', sa.Enum('active', 'emergency_services_called', 'staff_responding',
                                   'stabilized', 'transferred', 'resolved', 'cancelled',
                                   name='emergency_status_enum', native_enum=False),
                  nullable=False, server_default='active'),
        sa.Column('medical_context', sa.Text(), nullable=True),
        sa.Column('caller_id', sa.Integer(), nullable=True),
        sa.Column('caller_description', sa.Text(), nullable=True),
        sa.Column('emergency_services_called', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('emergency_services_called_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('emergency_services_eta_minutes', sa.Integer(), nullable=True),
        sa.Column('first_responder_staff_ids', sa.Text(), nullable=True),
        sa.Column('aed_used', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('aed_location_id', sa.Integer(), nullable=True),
        sa.Column('first_aid_kit_location_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('resolved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('resolved_by_id', sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(['patron_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['branch_id'], ['branches.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['caller_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['resolved_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )

    # Create indexes for medical_emergency_alerts
    op.create_index('ix_medical_emergency_alerts_patron_id', 'medical_emergency_alerts', ['patron_id'])
    op.create_index('ix_medical_emergency_alerts_branch_id', 'medical_emergency_alerts', ['branch_id'])
    op.create_index('ix_medical_emergency_alerts_emergency_type', 'medical_emergency_alerts', ['emergency_type'])
    op.create_index('ix_medical_emergency_alerts_status', 'medical_emergency_alerts', ['status'])
    op.create_index('ix_medical_emergency_alerts_created_at', 'medical_emergency_alerts', ['created_at'])
    op.create_index('ix_medical_emergency_alerts_emergency_services_called', 'medical_emergency_alerts',
                    ['emergency_services_called'])

    # Create staff_medical_training table
    op.create_table(
        'staff_medical_training',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('staff_id', sa.Integer(), nullable=False),
        sa.Column('cpr_certified', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('cpr_expiration_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('first_aid_certified', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('first_aid_expiration_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('aed_trained', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('aed_training_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('available_for_emergency_response', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('medical_response_notes', sa.Text(), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['staff_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('staff_id')
    )

    op.create_index('ix_staff_medical_training_staff_id', 'staff_medical_training', ['staff_id'])
    op.create_index('ix_staff_medical_training_cpr_certified', 'staff_medical_training', ['cpr_certified'])
    op.create_index('ix_staff_medical_training_first_aid_certified', 'staff_medical_training', ['first_aid_certified'])
    op.create_index('ix_staff_medical_training_aed_trained', 'staff_medical_training', ['aed_trained'])
    op.create_index('ix_staff_medical_training_available', 'staff_medical_training', ['available_for_emergency_response'])

    # Create patron_medical_info table
    op.create_table(
        'patron_medical_info',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('patron_id', sa.Integer(), nullable=False),
        sa.Column('allergies', sa.Text(), nullable=True),
        sa.Column('medical_conditions', sa.Text(), nullable=True),
        sa.Column('medications', sa.Text(), nullable=True),
        sa.Column('medical_notes', sa.Text(), nullable=True),
        sa.Column('emergency_contact_1_name', sa.String(100), nullable=True),
        sa.Column('emergency_contact_1_phone', sa.String(20), nullable=True),
        sa.Column('emergency_contact_1_relationship', sa.String(50), nullable=True),
        sa.Column('emergency_contact_2_name', sa.String(100), nullable=True),
        sa.Column('emergency_contact_2_phone', sa.String(20), nullable=True),
        sa.Column('emergency_contact_2_relationship', sa.String(50), nullable=True),
        sa.Column('primary_physician_name', sa.String(100), nullable=True),
        sa.Column('primary_physician_phone', sa.String(20), nullable=True),
        sa.Column('medical_record_number', sa.String(50), nullable=True),
        sa.Column('visible_to_staff', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['patron_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('patron_id')
    )

    op.create_index('ix_patron_medical_info_patron_id', 'patron_medical_info', ['patron_id'])
    op.create_index('ix_patron_medical_info_visible_to_staff', 'patron_medical_info', ['visible_to_staff'])

    # Create aed_locations table
    op.create_table(
        'aed_locations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('branch_id', sa.Integer(), nullable=False),
        sa.Column('location_description', sa.String(200), nullable=False),
        sa.Column('room_number', sa.String(50), nullable=True),
        sa.Column('floor', sa.String(50), nullable=True),
        sa.Column('latitude', sa.Float(), nullable=True),
        sa.Column('longitude', sa.Float(), nullable=True),
        sa.Column('access_instructions', sa.Text(), nullable=True),
        sa.Column('visible_signage', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('directional_signage', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('last_inspection_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('battery_installed', sa.DateTime(timezone=True), nullable=True),
        sa.Column('pads_installed', sa.DateTime(timezone=True), nullable=True),
        sa.Column('in_service', sa.Boolean(), nullable=False, server_default='true'),
        sa.ForeignKeyConstraint(['branch_id'], ['branches.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )

    op.create_index('ix_aed_locations_branch_id', 'aed_locations', ['branch_id'])
    op.create_index('ix_aed_locations_in_service', 'aed_locations', ['in_service'])

    # Create first_aid_kit_locations table
    op.create_table(
        'first_aid_kit_locations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('branch_id', sa.Integer(), nullable=False),
        sa.Column('location_description', sa.String(200), nullable=False),
        sa.Column('room_number', sa.String(50), nullable=True),
        sa.Column('floor', sa.String(50), nullable=True),
        sa.Column('access_instructions', sa.Text(), nullable=True),
        sa.Column('visible_signage', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('staff_trained', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('kit_type', sa.String(50), nullable=False, server_default='standard'),
        sa.Column('last_checked_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('in_service', sa.Boolean(), nullable=False, server_default='true'),
        sa.ForeignKeyConstraint(['branch_id'], ['branches.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )

    op.create_index('ix_first_aid_kit_locations_branch_id', 'first_aid_kit_locations', ['branch_id'])
    op.create_index('ix_first_aid_kit_locations_in_service', 'first_aid_kit_locations', ['in_service'])

    # Add foreign keys for medical_emergency_alerts that reference AED and First Aid Kit locations
    op.create_foreign_key(
        'fk_medical_emergency_alerts_aed_location_id',
        'medical_emergency_alerts', 'aed_locations',
        ['aed_location_id'], ['id'],
        ondelete='SET NULL'
    )
    op.create_foreign_key(
        'fk_medical_emergency_alerts_first_aid_kit_location_id',
        'medical_emergency_alerts', 'first_aid_kit_locations',
        ['first_aid_kit_location_id'], ['id'],
        ondelete='SET NULL'
    )


def downgrade() -> None:
    # Drop foreign keys
    op.drop_constraint('fk_medical_emergency_alerts_first_aid_kit_location_id', 'medical_emergency_alerts')
    op.drop_constraint('fk_medical_emergency_alerts_aed_location_id', 'medical_emergency_alerts')

    # Drop indexes for first_aid_kit_locations
    op.drop_index('ix_first_aid_kit_locations_in_service', table_name='first_aid_kit_locations')
    op.drop_index('ix_first_aid_kit_locations_branch_id', table_name='first_aid_kit_locations')
    op.drop_table('first_aid_kit_locations')

    # Drop indexes for aed_locations
    op.drop_index('ix_aed_locations_in_service', table_name='aed_locations')
    op.drop_index('ix_aed_locations_branch_id', table_name='aed_locations')
    op.drop_table('aed_locations')

    # Drop indexes for patron_medical_info
    op.drop_index('ix_patron_medical_info_visible_to_staff', table_name='patron_medical_info')
    op.drop_index('ix_patron_medical_info_patron_id', table_name='patron_medical_info')
    op.drop_table('patron_medical_info')

    # Drop indexes for staff_medical_training
    op.drop_index('ix_staff_medical_training_available', table_name='staff_medical_training')
    op.drop_index('ix_staff_medical_training_aed_trained', table_name='staff_medical_training')
    op.drop_index('ix_staff_medical_training_first_aid_certified', table_name='staff_medical_training')
    op.drop_index('ix_staff_medical_training_cpr_certified', table_name='staff_medical_training')
    op.drop_index('ix_staff_medical_training_staff_id', table_name='staff_medical_training')
    op.drop_table('staff_medical_training')

    # Drop indexes for medical_emergency_alerts
    op.drop_index('ix_medical_emergency_alerts_emergency_services_called', table_name='medical_emergency_alerts')
    op.drop_index('ix_medical_emergency_alerts_created_at', table_name='medical_emergency_alerts')
    op.drop_index('ix_medical_emergency_alerts_status', table_name='medical_emergency_alerts')
    op.drop_index('ix_medical_emergency_alerts_emergency_type', table_name='medical_emergency_alerts')
    op.drop_index('ix_medical_emergency_alerts_branch_id', table_name='medical_emergency_alerts')
    op.drop_index('ix_medical_emergency_alerts_patron_id', table_name='medical_emergency_alerts')
    op.drop_table('medical_emergency_alerts')

    # Drop enums
    op.execute('DROP TYPE IF EXISTS emergency_status_enum')
    op.execute('DROP TYPE IF EXISTS emergency_severity_enum')
    op.execute('DROP TYPE IF EXISTS emergency_type_enum')
