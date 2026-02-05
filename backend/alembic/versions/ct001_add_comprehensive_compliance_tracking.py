"""Add comprehensive compliance tracking system

This migration creates tables for comprehensive compliance tracking:

1. ada_compliance - ADA accessibility status and requirements
2. cipa_compliance_tracking - CIPA internet filtering compliance
3. coppa_compliance - COPPA children's data protection
4. pci_compliance - PCI DSS payment card industry compliance
5. state_library_requirements - State-specific library regulations
6. insurance_policies - Insurance coverage tracking
7. liability_incidents - Liability incident documentation
8. safety_inspections - Safety inspection schedule and results
9. staff_certifications - Staff credential and certification tracking
10. policy_reviews - Policy review scheduling
11. audit_readiness_checklists - Audit preparation checklists
12. compliance_deadline_alerts - Deadline alert tracking and notifications

Revision ID: ct001_add_compliance_tracking
Revises: wrm001
Create Date: 2026-02-05
"""
from typing import Sequence, Union
import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import ARRAY, JSONB

revision: str = 'ct001_add_compliance_tracking'
down_revision: Union[str, None] = 'wrm001'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create ada_compliance table
    op.create_table(
        'ada_compliance',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('organization_id', sa.Integer(), nullable=False),
        sa.Column('status', sa.Enum('compliant', 'partial', 'non_compliant', 'under_remediation', 'exemption_granted', name='adastatus', create_type=False), nullable=False, server_default='partial'),
        sa.Column('last_assessment_date', sa.Date(), nullable=True),
        sa.Column('next_assessment_due', sa.Date(), nullable=True),
        sa.Column('assessment_provider', sa.String(length=200), nullable=True),
        sa.Column('physical_accessibility', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('adaptive_technology', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('accessible_bathrooms', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('accessible_parking', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('service_animal_policy', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('braille_materials', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('large_print_available', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('audio_formats_available', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('accessible_website', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('accessible_catalog', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('remediation_in_progress', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('remediation_budget', sa.Float(), nullable=True),
        sa.Column('identified_gaps', JSONB(), nullable=False, server_default='{}'),
        sa.Column('ada_coordinator_id', sa.Integer(), nullable=True),
        sa.Column('ada_policy_document', sa.String(length=500), nullable=True),
        sa.Column('accessibility_statement', sa.Text(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['ada_coordinator_id'], ['users.id'], ondelete='SET NULL')
    )
    op.create_index('ix_ada_compliance_org', 'ada_compliance', ['organization_id'])
    op.create_index('ix_ada_compliance_status', 'ada_compliance', ['status'])
    op.create_index('ix_ada_compliance_due_date', 'ada_compliance', ['next_assessment_due'])

    # Create cipa_compliance_tracking table
    op.create_table(
        'cipa_compliance_tracking',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('organization_id', sa.Integer(), nullable=False),
        sa.Column('status', sa.Enum('compliant', 'monitoring_required', 'non_compliant', 'pending_implementation', name='cipastatus', create_type=False), nullable=False, server_default='compliant'),
        sa.Column('blocking_filter_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('monitoring_software_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('content_blocks', ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('internet_use_policy', sa.String(length=500), nullable=True),
        sa.Column('written_policy_effective_date', sa.Date(), nullable=True),
        sa.Column('policy_approved_by', sa.String(length=200), nullable=True),
        sa.Column('monitor_activity', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('monitor_behavior', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('monitor_email', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('staff_trained_on_policy', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('staff_training_date', sa.Date(), nullable=True),
        sa.Column('minor_notification_provided', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('parent_notification_provided', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('educational_exemptions_allowed', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('authorized_staff_can_bypass', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('last_check_date', sa.Date(), nullable=True),
        sa.Column('next_check_due', sa.Date(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_cipa_org', 'cipa_compliance_tracking', ['organization_id'])
    op.create_index('ix_cipa_status', 'cipa_compliance_tracking', ['status'])

    # Create coppa_compliance table
    op.create_table(
        'coppa_compliance',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('organization_id', sa.Integer(), nullable=False),
        sa.Column('status', sa.Enum('compliant', 'minor_collection_prohibited', 'parental_consent_required', 'needs_audit', name='coppastatus', create_type=False), nullable=False, server_default='compliant'),
        sa.Column('coppa_compliant_policy', sa.String(length=500), nullable=True),
        sa.Column('privacy_policy_for_minors', sa.String(length=500), nullable=True),
        sa.Column('parental_consent_process', sa.Text(), nullable=True),
        sa.Column('collect_personal_data_from_minors', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('requires_parental_consent', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('minor_data_is_encrypted', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('minor_data_retention_months', sa.Integer(), nullable=False, server_default='12'),
        sa.Column('parents_can_review_data', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('parents_can_delete_data', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('parents_can_opt_out', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('staff_trained_on_coppa', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('staff_training_date', sa.Date(), nullable=True),
        sa.Column('next_training_due', sa.Date(), nullable=True),
        sa.Column('data_security_audit_date', sa.Date(), nullable=True),
        sa.Column('next_security_audit_due', sa.Date(), nullable=True),
        sa.Column('incident_response_plan', sa.String(length=500), nullable=True),
        sa.Column('ftc_notification_required', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('ftc_notification_sent_date', sa.Date(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_coppa_org', 'coppa_compliance', ['organization_id'])
    op.create_index('ix_coppa_status', 'coppa_compliance', ['status'])

    # Create pci_compliance table
    op.create_table(
        'pci_compliance',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('organization_id', sa.Integer(), nullable=False),
        sa.Column('status', sa.Enum('not_applicable', 'compliant', 'non_compliant', 'in_remediation', 'assessment_pending', name='pcistatus', create_type=False), nullable=False, server_default='not_applicable'),
        sa.Column('accepts_credit_cards', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('uses_payment_processor', sa.String(length=200), nullable=True),
        sa.Column('payment_processor_pci_certified', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('stores_card_data', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('card_data_encrypted', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('card_data_tokenized', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('never_stores_cvv', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('firewall_in_place', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('antivirus_updated', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('strong_passwords_enforced', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('network_regularly_tested', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('assessment_type', sa.String(length=50), nullable=True),
        sa.Column('assessment_date', sa.Date(), nullable=True),
        sa.Column('next_assessment_due', sa.Date(), nullable=True),
        sa.Column('assessor_name', sa.String(length=200), nullable=True),
        sa.Column('pci_dss_level', sa.Integer(), nullable=True),
        sa.Column('current_certification_expires', sa.Date(), nullable=True),
        sa.Column('certificate_file', sa.String(length=500), nullable=True),
        sa.Column('data_breach_incident_plan', sa.String(length=500), nullable=True),
        sa.Column('breach_notification_procedures', sa.Text(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_pci_org', 'pci_compliance', ['organization_id'])
    op.create_index('ix_pci_status', 'pci_compliance', ['status'])
    op.create_index('ix_pci_assessment_due', 'pci_compliance', ['next_assessment_due'])

    # Create state_library_requirements table
    op.create_table(
        'state_library_requirements',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('organization_id', sa.Integer(), nullable=False),
        sa.Column('state_code', sa.String(length=2), nullable=False),
        sa.Column('requirement_name', sa.String(length=300), nullable=False),
        sa.Column('requirement_description', sa.Text(), nullable=True),
        sa.Column('regulation_citation', sa.String(length=200), nullable=True),
        sa.Column('status', sa.Enum('compliant', 'non_compliant', 'partial_compliance', 'under_review', 'waiver_obtained', name='statecompliancestatus', create_type=False), nullable=False, server_default='under_review'),
        sa.Column('compliance_deadline', sa.Date(), nullable=True),
        sa.Column('last_verified_date', sa.Date(), nullable=True),
        sa.Column('next_verification_due', sa.Date(), nullable=True),
        sa.Column('annual_report_required', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('annual_report_due_date', sa.Date(), nullable=True),
        sa.Column('annual_report_submitted', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('annual_report_file', sa.String(length=500), nullable=True),
        sa.Column('supporting_documents', JSONB(), nullable=False, server_default='{}'),
        sa.Column('responsible_person_id', sa.Integer(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['responsible_person_id'], ['users.id'], ondelete='SET NULL'),
        sa.UniqueConstraint('organization_id', 'state_code', 'requirement_name', name='uq_state_requirement')
    )
    op.create_index('ix_state_req_org', 'state_library_requirements', ['organization_id'])
    op.create_index('ix_state_req_state', 'state_library_requirements', ['state_code'])
    op.create_index('ix_state_req_status', 'state_library_requirements', ['status'])
    op.create_index('ix_state_req_deadline', 'state_library_requirements', ['compliance_deadline'])

    # Create insurance_policies table
    op.create_table(
        'insurance_policies',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('organization_id', sa.Integer(), nullable=False),
        sa.Column('policy_type', sa.Enum('general_liability', 'property_insurance', 'cyber_liability', 'directors_officers', 'employee_injury', 'volunteer_liability', 'coverage_gap', name='insurancetype', create_type=False), nullable=False),
        sa.Column('policy_name', sa.String(length=200), nullable=False),
        sa.Column('policy_number', sa.String(length=100), nullable=False, unique=True),
        sa.Column('provider_name', sa.String(length=200), nullable=False),
        sa.Column('coverage_amount', sa.Float(), nullable=False),
        sa.Column('deductible', sa.Float(), nullable=False),
        sa.Column('effective_date', sa.Date(), nullable=False),
        sa.Column('expiration_date', sa.Date(), nullable=False),
        sa.Column('renewal_reminder_days_before', sa.Integer(), nullable=False, server_default='60'),
        sa.Column('auto_renews', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('renewal_pending', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('renewal_quote_received', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('new_renewal_date', sa.Date(), nullable=True),
        sa.Column('claims_filed', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('recent_claim_date', sa.Date(), nullable=True),
        sa.Column('claims_notes', sa.Text(), nullable=True),
        sa.Column('policy_document', sa.String(length=500), nullable=True),
        sa.Column('certificate_of_insurance', sa.String(length=500), nullable=True),
        sa.Column('endorsements', JSONB(), nullable=False, server_default='{}'),
        sa.Column('modifications', sa.Text(), nullable=True),
        sa.Column('broker_name', sa.String(length=200), nullable=True),
        sa.Column('broker_contact', sa.String(length=200), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_insurance_org', 'insurance_policies', ['organization_id'])
    op.create_index('ix_insurance_type', 'insurance_policies', ['policy_type'])
    op.create_index('ix_insurance_expiration', 'insurance_policies', ['expiration_date'])

    # Create liability_incidents table
    op.create_table(
        'liability_incidents',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('organization_id', sa.Integer(), nullable=False),
        sa.Column('incident_date', sa.Date(), nullable=False),
        sa.Column('incident_type', sa.String(length=200), nullable=False),
        sa.Column('incident_description', sa.Text(), nullable=False),
        sa.Column('location', sa.String(length=200), nullable=False),
        sa.Column('involved_person_name', sa.String(length=200), nullable=True),
        sa.Column('involved_person_email', sa.String(length=200), nullable=True),
        sa.Column('involved_person_phone', sa.String(length=20), nullable=True),
        sa.Column('witness_names', ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('incident_reported_date', sa.Date(), nullable=False),
        sa.Column('reported_to', sa.String(length=200), nullable=True),
        sa.Column('report_number', sa.String(length=100), nullable=True),
        sa.Column('claim_filed', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('claim_number', sa.String(length=100), nullable=True),
        sa.Column('claim_filed_date', sa.Date(), nullable=True),
        sa.Column('claim_status', sa.String(length=50), nullable=True),
        sa.Column('incident_photos', JSONB(), nullable=False, server_default='{}'),
        sa.Column('incident_report_file', sa.String(length=500), nullable=True),
        sa.Column('resolved', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('resolution_date', sa.Date(), nullable=True),
        sa.Column('resolution_notes', sa.Text(), nullable=True),
        sa.Column('follow_up_actions', ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('follow_up_complete', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_incident_org', 'liability_incidents', ['organization_id'])
    op.create_index('ix_incident_date', 'liability_incidents', ['incident_date'])
    op.create_index('ix_incident_claim', 'liability_incidents', ['claim_filed'])

    # Create safety_inspections table
    op.create_table(
        'safety_inspections',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('organization_id', sa.Integer(), nullable=False),
        sa.Column('inspection_type', sa.Enum('fire_safety', 'building_code', 'emergency_preparedness', 'equipment_safety', 'electrical', 'plumbing', 'accessibility', 'hazmat', name='safetyinspectiontype', create_type=False), nullable=False),
        sa.Column('location', sa.String(length=200), nullable=False),
        sa.Column('last_inspection_date', sa.Date(), nullable=True),
        sa.Column('next_inspection_due', sa.Date(), nullable=False),
        sa.Column('frequency_months', sa.Integer(), nullable=False),
        sa.Column('regulatory_requirement', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('inspector_name', sa.String(length=200), nullable=True),
        sa.Column('inspector_company', sa.String(length=200), nullable=True),
        sa.Column('inspector_license', sa.String(length=100), nullable=True),
        sa.Column('inspector_contact', sa.String(length=200), nullable=True),
        sa.Column('findings', JSONB(), nullable=False, server_default='{}'),
        sa.Column('passed', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('critical_issues', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('non_critical_issues', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('remediation_required', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('remediation_deadline', sa.Date(), nullable=True),
        sa.Column('remediation_completed', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('remediation_completion_date', sa.Date(), nullable=True),
        sa.Column('remediation_verified', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('inspection_report', sa.String(length=500), nullable=True),
        sa.Column('photos', JSONB(), nullable=False, server_default='{}'),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_inspection_org', 'safety_inspections', ['organization_id'])
    op.create_index('ix_inspection_type', 'safety_inspections', ['inspection_type'])
    op.create_index('ix_inspection_due_date', 'safety_inspections', ['next_inspection_due'])
    op.create_index('ix_inspection_passed', 'safety_inspections', ['passed'])

    # Create staff_certifications table
    op.create_table(
        'staff_certifications',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('organization_id', sa.Integer(), nullable=False),
        sa.Column('certification_type', sa.Enum('cpr_first_aid', 'food_handler', 'mental_health_training', 'background_check', 'mandatory_reporter', 'accessibility_training', 'data_protection', 'library_mls', 'specialized_skill', name='certificationtype', create_type=False), nullable=False),
        sa.Column('certification_name', sa.String(length=200), nullable=False),
        sa.Column('issuing_organization', sa.String(length=200), nullable=False),
        sa.Column('obtained_date', sa.Date(), nullable=False),
        sa.Column('expiration_date', sa.Date(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('renewal_required', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('renewal_frequency_months', sa.Integer(), nullable=True),
        sa.Column('next_renewal_due', sa.Date(), nullable=True),
        sa.Column('renewal_in_progress', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('credential_number', sa.String(length=100), nullable=True),
        sa.Column('certificate_file', sa.String(length=500), nullable=True),
        sa.Column('verification_date', sa.Date(), nullable=True),
        sa.Column('verified', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('verified_by_id', sa.Integer(), nullable=True),
        sa.Column('verified_date', sa.Date(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['verified_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.UniqueConstraint('user_id', 'certification_type', 'issuing_organization', name='uq_staff_certification')
    )
    op.create_index('ix_cert_user', 'staff_certifications', ['user_id'])
    op.create_index('ix_cert_org', 'staff_certifications', ['organization_id'])
    op.create_index('ix_cert_type', 'staff_certifications', ['certification_type'])
    op.create_index('ix_cert_expiration', 'staff_certifications', ['expiration_date'])
    op.create_index('ix_cert_renewal_due', 'staff_certifications', ['next_renewal_due'])

    # Create policy_reviews table
    op.create_table(
        'policy_reviews',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('organization_id', sa.Integer(), nullable=False),
        sa.Column('policy_name', sa.String(length=300), nullable=False),
        sa.Column('policy_description', sa.Text(), nullable=True),
        sa.Column('policy_category', sa.String(length=100), nullable=False),
        sa.Column('current_version', sa.String(length=20), nullable=False, server_default='1.0'),
        sa.Column('last_updated_date', sa.Date(), nullable=True),
        sa.Column('status', sa.Enum('current', 'pending_review', 'under_revision', 'approved', 'archived', name='policyreviewstatus', create_type=False), nullable=False, server_default='current'),
        sa.Column('review_frequency_months', sa.Integer(), nullable=False),
        sa.Column('last_review_date', sa.Date(), nullable=True),
        sa.Column('next_review_due', sa.Date(), nullable=False),
        sa.Column('requires_board_approval', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('board_approval_date', sa.Date(), nullable=True),
        sa.Column('approved_by_id', sa.Integer(), nullable=True),
        sa.Column('revision_notes', sa.Text(), nullable=True),
        sa.Column('under_revision', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('revision_deadline', sa.Date(), nullable=True),
        sa.Column('policy_document', sa.String(length=500), nullable=True),
        sa.Column('previous_versions', JSONB(), nullable=False, server_default='{}'),
        sa.Column('owner_id', sa.Integer(), nullable=True),
        sa.Column('reviewer_ids', ARRAY(sa.Integer()), nullable=False, server_default='{}'),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['approved_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['owner_id'], ['users.id'], ondelete='SET NULL')
    )
    op.create_index('ix_policy_org', 'policy_reviews', ['organization_id'])
    op.create_index('ix_policy_category', 'policy_reviews', ['policy_category'])
    op.create_index('ix_policy_review_due', 'policy_reviews', ['next_review_due'])
    op.create_index('ix_policy_status', 'policy_reviews', ['status'])

    # Create audit_readiness_checklists table
    op.create_table(
        'audit_readiness_checklists',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('organization_id', sa.Integer(), nullable=False),
        sa.Column('audit_type', sa.String(length=200), nullable=False),
        sa.Column('created_for_audit_date', sa.Date(), nullable=True),
        sa.Column('checklist_created_date', sa.Date(), nullable=False),
        sa.Column('checklist_last_updated_date', sa.Date(), nullable=False),
        sa.Column('items', JSONB(), nullable=False, server_default='{}'),
        sa.Column('items_complete', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('items_in_progress', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('items_not_ready', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('items_total', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('completion_percentage', sa.Float(), nullable=False, server_default='0.0'),
        sa.Column('overall_ready', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('documentation_complete', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('staff_informed', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('resources_allocated', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('auditor_name', sa.String(length=200), nullable=True),
        sa.Column('auditor_company', sa.String(length=200), nullable=True),
        sa.Column('audit_start_date', sa.Date(), nullable=True),
        sa.Column('audit_end_date', sa.Date(), nullable=True),
        sa.Column('audit_completed', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('audit_findings', sa.Text(), nullable=True),
        sa.Column('audit_report_file', sa.String(length=500), nullable=True),
        sa.Column('follow_up_items', JSONB(), nullable=False, server_default='{}'),
        sa.Column('follow_up_complete', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_audit_org', 'audit_readiness_checklists', ['organization_id'])
    op.create_index('ix_audit_type', 'audit_readiness_checklists', ['audit_type'])
    op.create_index('ix_audit_ready', 'audit_readiness_checklists', ['overall_ready'])

    # Create compliance_deadline_alerts table
    op.create_table(
        'compliance_deadline_alerts',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('organization_id', sa.Integer(), nullable=False),
        sa.Column('alert_type', sa.String(length=100), nullable=False),
        sa.Column('source_model', sa.String(length=100), nullable=False),
        sa.Column('source_id', sa.Integer(), nullable=False),
        sa.Column('deadline_date', sa.Date(), nullable=False),
        sa.Column('days_until_deadline', sa.Integer(), nullable=False),
        sa.Column('alert_triggered', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('first_alert_sent', sa.Date(), nullable=True),
        sa.Column('reminder_alerts_sent', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('last_alert_sent', sa.Date(), nullable=True),
        sa.Column('final_alert_sent', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('recipient_ids', ARRAY(sa.Integer()), nullable=False, server_default='{}'),
        sa.Column('recipient_emails', ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('escalated', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('escalated_to', sa.String(length=200), nullable=True),
        sa.Column('escalation_date', sa.Date(), nullable=True),
        sa.Column('item_completed', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('completion_date', sa.Date(), nullable=True),
        sa.Column('completion_notes', sa.Text(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_alert_org', 'compliance_deadline_alerts', ['organization_id'])
    op.create_index('ix_alert_type', 'compliance_deadline_alerts', ['alert_type'])
    op.create_index('ix_alert_deadline', 'compliance_deadline_alerts', ['deadline_date'])
    op.create_index('ix_alert_triggered', 'compliance_deadline_alerts', ['alert_triggered'])


def downgrade() -> None:
    # Drop all compliance tracking tables in reverse order
    op.drop_index('ix_alert_triggered', 'compliance_deadline_alerts')
    op.drop_index('ix_alert_deadline', 'compliance_deadline_alerts')
    op.drop_index('ix_alert_type', 'compliance_deadline_alerts')
    op.drop_index('ix_alert_org', 'compliance_deadline_alerts')
    op.drop_table('compliance_deadline_alerts')

    op.drop_index('ix_audit_ready', 'audit_readiness_checklists')
    op.drop_index('ix_audit_type', 'audit_readiness_checklists')
    op.drop_index('ix_audit_org', 'audit_readiness_checklists')
    op.drop_table('audit_readiness_checklists')

    op.drop_index('ix_policy_status', 'policy_reviews')
    op.drop_index('ix_policy_review_due', 'policy_reviews')
    op.drop_index('ix_policy_category', 'policy_reviews')
    op.drop_index('ix_policy_org', 'policy_reviews')
    op.drop_table('policy_reviews')

    op.drop_index('ix_cert_renewal_due', 'staff_certifications')
    op.drop_index('ix_cert_expiration', 'staff_certifications')
    op.drop_index('ix_cert_type', 'staff_certifications')
    op.drop_index('ix_cert_org', 'staff_certifications')
    op.drop_index('ix_cert_user', 'staff_certifications')
    op.drop_table('staff_certifications')

    op.drop_index('ix_inspection_passed', 'safety_inspections')
    op.drop_index('ix_inspection_due_date', 'safety_inspections')
    op.drop_index('ix_inspection_type', 'safety_inspections')
    op.drop_index('ix_inspection_org', 'safety_inspections')
    op.drop_table('safety_inspections')

    op.drop_index('ix_incident_claim', 'liability_incidents')
    op.drop_index('ix_incident_date', 'liability_incidents')
    op.drop_index('ix_incident_org', 'liability_incidents')
    op.drop_table('liability_incidents')

    op.drop_index('ix_insurance_expiration', 'insurance_policies')
    op.drop_index('ix_insurance_type', 'insurance_policies')
    op.drop_index('ix_insurance_org', 'insurance_policies')
    op.drop_table('insurance_policies')

    op.drop_index('ix_state_req_deadline', 'state_library_requirements')
    op.drop_index('ix_state_req_status', 'state_library_requirements')
    op.drop_index('ix_state_req_state', 'state_library_requirements')
    op.drop_index('ix_state_req_org', 'state_library_requirements')
    op.drop_table('state_library_requirements')

    op.drop_index('ix_pci_assessment_due', 'pci_compliance')
    op.drop_index('ix_pci_status', 'pci_compliance')
    op.drop_index('ix_pci_org', 'pci_compliance')
    op.drop_table('pci_compliance')

    op.drop_index('ix_coppa_status', 'coppa_compliance')
    op.drop_index('ix_coppa_org', 'coppa_compliance')
    op.drop_table('coppa_compliance')

    op.drop_index('ix_cipa_status', 'cipa_compliance_tracking')
    op.drop_index('ix_cipa_org', 'cipa_compliance_tracking')
    op.drop_table('cipa_compliance_tracking')

    op.drop_index('ix_ada_compliance_due_date', 'ada_compliance')
    op.drop_index('ix_ada_compliance_status', 'ada_compliance')
    op.drop_index('ix_ada_compliance_org', 'ada_compliance')
    op.drop_table('ada_compliance')
