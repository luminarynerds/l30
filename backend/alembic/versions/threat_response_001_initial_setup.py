"""
Add Active Threat Response System tables

This migration creates comprehensive tables for active threat management:

1. ThreatAlert - Core threat incident tracking
2. StaffCheckIn - Staff accountability during threats
3. EvacuationRoute - Defined evacuation routes for facilities
4. RallyPoint - Assembly points for evacuees
5. EvacuationEvent - Evacuation execution tracking
6. ReunificationEvent - Child reunification with guardians
7. MediaResponseProtocol - Pre-configured media statements
8. AllClearAnnouncement - All-clear notification tracking
9. ThreatResponsePlan - Facility threat response configuration

Revision ID: threat_response_001
Revises: manga_cataloging_efficiency_features
Create Date: 2026-02-05
"""

from typing import Sequence, Union
import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSON

revision: str = 'threat_response_001'
down_revision: Union[str, None] = 'manga_cataloging_efficiency_features'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create active threat response tables."""

    # Create enums
    op.execute("""
        CREATE TYPE threattype AS ENUM (
            'active_shooter', 'armed_intruder', 'bomb_threat',
            'chemical_biological', 'structural_emergency', 'other'
        )
    """)

    op.execute("""
        CREATE TYPE threatlevel AS ENUM (
            'shelter_in_place', 'evacuation', 'all_clear'
        )
    """)

    # ThreatAlert table
    op.create_table(
        'threat_alerts',
        sa.Column('id', sa.Integer, primary_key=True, index=True),
        sa.Column('threat_type', sa.Enum('active_shooter', 'armed_intruder', 'bomb_threat',
                                         'chemical_biological', 'structural_emergency', 'other',
                                         name='threattype'), nullable=False, index=True),
        sa.Column('threat_level', sa.Enum('shelter_in_place', 'evacuation', 'all_clear',
                                          name='threatlevel'), nullable=False, index=True),
        sa.Column('branch_id', sa.Integer, sa.ForeignKey('branches.id', ondelete='CASCADE'), index=True),
        sa.Column('location_description', sa.String(255)),
        sa.Column('specific_area', sa.String(255)),
        sa.Column('latitude', sa.Float),
        sa.Column('longitude', sa.Float),
        sa.Column('description', sa.Text),
        sa.Column('external_information', sa.Text),
        sa.Column('threat_location_address', sa.String(500)),
        sa.Column('dispatch_called', sa.Boolean, default=False, index=True),
        sa.Column('dispatch_time', sa.DateTime(timezone=True)),
        sa.Column('dispatch_call_id', sa.String(100)),
        sa.Column('dispatch_notes', sa.Text),
        sa.Column('lockdown_initiated', sa.Boolean, default=False, index=True),
        sa.Column('lockdown_time', sa.DateTime(timezone=True)),
        sa.Column('evacuation_initiated', sa.Boolean, default=False, index=True),
        sa.Column('evacuation_time', sa.DateTime(timezone=True)),
        sa.Column('total_staff_expected', sa.Integer, default=0),
        sa.Column('staff_checked_in', sa.Integer, default=0),
        sa.Column('staff_checked_in_safe', sa.Integer, default=0),
        sa.Column('staff_unaccounted', sa.Integer, default=0),
        sa.Column('total_patrons_expected', sa.Integer, default=0),
        sa.Column('patrons_accounted', sa.Integer, default=0),
        sa.Column('children_present', sa.Boolean, default=False),
        sa.Column('children_count', sa.Integer, default=0),
        sa.Column('parent_notification_sent', sa.Boolean, default=False),
        sa.Column('parent_notification_time', sa.DateTime(timezone=True)),
        sa.Column('media_responders_notified', sa.Boolean, default=False),
        sa.Column('media_notification_time', sa.DateTime(timezone=True)),
        sa.Column('media_statement', sa.Text),
        sa.Column('information_hotline', sa.String(20)),
        sa.Column('all_clear_issued', sa.Boolean, default=False, index=True),
        sa.Column('all_clear_time', sa.DateTime(timezone=True)),
        sa.Column('all_clear_initiated_by_id', sa.Integer, sa.ForeignKey('users.id', ondelete='SET NULL')),
        sa.Column('created_by_id', sa.Integer, sa.ForeignKey('users.id', ondelete='SET NULL')),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), index=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now()),
    )

    # StaffCheckIn table
    op.create_table(
        'staff_checkins',
        sa.Column('id', sa.Integer, primary_key=True, index=True),
        sa.Column('threat_alert_id', sa.Integer, sa.ForeignKey('threat_alerts.id', ondelete='CASCADE'), index=True, nullable=False),
        sa.Column('user_id', sa.Integer, sa.ForeignKey('users.id', ondelete='CASCADE'), index=True, nullable=False),
        sa.Column('is_safe', sa.Boolean, nullable=False, index=True, default=False),
        sa.Column('location', sa.String(255)),
        sa.Column('notes', sa.Text),
        sa.Column('checked_in_at', sa.DateTime(timezone=True), server_default=sa.func.now(), index=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now()),
    )

    # EvacuationRoute table
    op.create_table(
        'evacuation_routes',
        sa.Column('id', sa.Integer, primary_key=True, index=True),
        sa.Column('branch_id', sa.Integer, sa.ForeignKey('branches.id', ondelete='CASCADE'), index=True),
        sa.Column('route_name', sa.String(100), nullable=False),
        sa.Column('description', sa.Text),
        sa.Column('starting_point', sa.String(255), nullable=False),
        sa.Column('exit_point', sa.String(255), nullable=False),
        sa.Column('rally_point_id', sa.Integer, sa.ForeignKey('rally_points.id', ondelete='SET NULL')),
        sa.Column('waypoints', JSON, default=list),
        sa.Column('estimated_duration_seconds', sa.Integer),
        sa.Column('capacity', sa.Integer),
        sa.Column('is_active', sa.Boolean, default=True, index=True),
        sa.Column('last_tested', sa.DateTime(timezone=True)),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now()),
    )

    # RallyPoint table
    op.create_table(
        'rally_points',
        sa.Column('id', sa.Integer, primary_key=True, index=True),
        sa.Column('branch_id', sa.Integer, sa.ForeignKey('branches.id', ondelete='CASCADE'), index=True),
        sa.Column('name', sa.String(100), nullable=False),
        sa.Column('description', sa.Text),
        sa.Column('latitude', sa.Float, nullable=False),
        sa.Column('longitude', sa.Float, nullable=False),
        sa.Column('address', sa.String(500)),
        sa.Column('max_capacity', sa.Integer),
        sa.Column('covered', sa.Boolean, default=False),
        sa.Column('assembly_instructions', sa.Text),
        sa.Column('is_primary', sa.Boolean, default=False),
        sa.Column('is_active', sa.Boolean, default=True, index=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now()),
    )

    # EvacuationEvent table
    op.create_table(
        'evacuation_events',
        sa.Column('id', sa.Integer, primary_key=True, index=True),
        sa.Column('threat_alert_id', sa.Integer, sa.ForeignKey('threat_alerts.id', ondelete='CASCADE'), index=True, nullable=False),
        sa.Column('evacuation_route_id', sa.Integer, sa.ForeignKey('evacuation_routes.id', ondelete='SET NULL')),
        sa.Column('rally_point_id', sa.Integer, sa.ForeignKey('rally_points.id', ondelete='SET NULL')),
        sa.Column('people_evacuated', sa.Integer, default=0),
        sa.Column('people_sheltering', sa.Integer, default=0),
        sa.Column('evacuation_initiated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('last_confirmed_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    # ReunificationEvent table
    op.create_table(
        'reunification_events',
        sa.Column('id', sa.Integer, primary_key=True, index=True),
        sa.Column('threat_alert_id', sa.Integer, sa.ForeignKey('threat_alerts.id', ondelete='CASCADE'), index=True, nullable=False),
        sa.Column('child_patron_id', sa.Integer, sa.ForeignKey('users.id', ondelete='CASCADE')),
        sa.Column('parent_patron_id', sa.Integer, sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=True),
        sa.Column('parent_contact_name', sa.String(255)),
        sa.Column('parent_contact_phone', sa.String(20)),
        sa.Column('child_accounted', sa.Boolean, default=False),
        sa.Column('child_safe_location', sa.String(255)),
        sa.Column('child_reunified', sa.Boolean, default=False, index=True),
        sa.Column('reunification_time', sa.DateTime(timezone=True)),
        sa.Column('reunified_with', sa.String(255)),
        sa.Column('id_verified', sa.Boolean, default=False),
        sa.Column('authorization_verified', sa.Boolean, default=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now()),
    )

    # MediaResponseProtocol table
    op.create_table(
        'media_response_protocols',
        sa.Column('id', sa.Integer, primary_key=True, index=True),
        sa.Column('branch_id', sa.Integer, sa.ForeignKey('branches.id', ondelete='CASCADE'), index=True),
        sa.Column('name', sa.String(100), nullable=False),
        sa.Column('description', sa.Text),
        sa.Column('initial_statement', sa.Text, nullable=False),
        sa.Column('holding_statement', sa.Text, nullable=False),
        sa.Column('resolution_statement', sa.Text, nullable=False),
        sa.Column('condolence_statement', sa.Text),
        sa.Column('authorized_spokespersons', JSON, default=list),
        sa.Column('media_contact_number', sa.String(20)),
        sa.Column('information_hotline', sa.String(20)),
        sa.Column('coordinate_with_agencies', JSON, default=list),
        sa.Column('is_active', sa.Boolean, default=True, index=True),
        sa.Column('last_reviewed', sa.DateTime(timezone=True)),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now()),
    )

    # AllClearAnnouncement table
    op.create_table(
        'allclear_announcements',
        sa.Column('id', sa.Integer, primary_key=True, index=True),
        sa.Column('threat_alert_id', sa.Integer, sa.ForeignKey('threat_alerts.id', ondelete='CASCADE'), index=True, nullable=False),
        sa.Column('announcement_text', sa.Text, nullable=False),
        sa.Column('announced_by_id', sa.Integer, sa.ForeignKey('users.id', ondelete='SET NULL')),
        sa.Column('announced_via_intercom', sa.Boolean, default=False),
        sa.Column('announced_via_email', sa.Boolean, default=False),
        sa.Column('announced_via_sms', sa.Boolean, default=False),
        sa.Column('announced_via_app', sa.Boolean, default=False),
        sa.Column('staff_confirmed', sa.Integer, default=0),
        sa.Column('patrons_notified_count', sa.Integer, default=0),
        sa.Column('announced_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    # ThreatResponsePlan table
    op.create_table(
        'threat_response_plans',
        sa.Column('id', sa.Integer, primary_key=True, index=True),
        sa.Column('branch_id', sa.Integer, sa.ForeignKey('branches.id', ondelete='CASCADE'), index=True, unique=True),
        sa.Column('emergency_contact_name', sa.String(255), nullable=False),
        sa.Column('emergency_contact_phone', sa.String(20), nullable=False),
        sa.Column('emergency_contact_email', sa.String(255)),
        sa.Column('law_enforcement_liaison_name', sa.String(255)),
        sa.Column('law_enforcement_liaison_phone', sa.String(20)),
        sa.Column('law_enforcement_dispatch_center', sa.String(255)),
        sa.Column('law_enforcement_dispatch_phone', sa.String(20)),
        sa.Column('fire_department_contact', sa.String(255)),
        sa.Column('fire_department_phone', sa.String(20)),
        sa.Column('school_district_contact', sa.String(255)),
        sa.Column('school_district_phone', sa.String(20)),
        sa.Column('total_occupancy_capacity', sa.Integer),
        sa.Column('main_entrance_address', sa.String(500), nullable=False),
        sa.Column('alternative_entrance_address', sa.String(500)),
        sa.Column('security_personnel_assigned', sa.Integer, default=0),
        sa.Column('access_control_enabled', sa.Boolean, default=True),
        sa.Column('cctv_enabled', sa.Boolean, default=True),
        sa.Column('last_drill_date', sa.DateTime(timezone=True)),
        sa.Column('next_scheduled_drill', sa.DateTime(timezone=True)),
        sa.Column('staff_trained_count', sa.Integer, default=0),
        sa.Column('is_active', sa.Boolean, default=True, index=True),
        sa.Column('last_reviewed', sa.DateTime(timezone=True)),
        sa.Column('reviewed_by_id', sa.Integer, sa.ForeignKey('users.id', ondelete='SET NULL')),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now()),
    )

    # Create indexes for performance
    op.create_index('ix_threat_alerts_branch_created', 'threat_alerts', ['branch_id', 'created_at'])
    op.create_index('ix_staff_checkins_alert_user', 'staff_checkins', ['threat_alert_id', 'user_id'])
    op.create_index('ix_reunification_child', 'reunification_events', ['child_patron_id'])
    op.create_index('ix_rallyphysicalpoints_branch', 'rally_points', ['branch_id'])
    op.create_index('ix_evacroutes_branch', 'evacuation_routes', ['branch_id'])


def downgrade() -> None:
    """Drop active threat response tables."""

    # Drop tables (order matters for foreign keys)
    op.drop_table('threat_response_plans')
    op.drop_table('allclear_announcements')
    op.drop_table('media_response_protocols')
    op.drop_table('reunification_events')
    op.drop_table('evacuation_events')
    op.drop_table('rally_points')
    op.drop_table('evacuation_routes')
    op.drop_table('staff_checkins')
    op.drop_table('threat_alerts')

    # Drop enums
    op.execute('DROP TYPE IF EXISTS threatlevel')
    op.execute('DROP TYPE IF EXISTS threattype')
