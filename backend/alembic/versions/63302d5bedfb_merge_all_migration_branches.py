"""
Merge all migration branches

Revision ID: 63302d5bedfb
Revises: add_card_expires_001, add_database_subscriptions, add_equipment_deposits_instructions, add_external_resources_001, add_marketing_communications, add_privacy_audit_tracking_reading_lists, age001, audit_immutability_001, bm_add_agenda_published, cannabis_review_edit_tracking_001, cf001, cipa_compliance_001, fix_indie_reading_lists_privacy, indie_review_soft_delete_001, prr01_add_public_records, rr001_add_review_response_system, state001
Create Date: 2026-02-01 22:55:20.278945
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = '63302d5bedfb'
down_revision: Union[str, None] = ('add_card_expires_001', 'add_database_subscriptions', 'add_equipment_deposits_instructions', 'add_external_resources_001', 'add_marketing_communications', 'add_privacy_audit_tracking_reading_lists', 'age001', 'audit_immutability_001', 'bm_add_agenda_published', 'cannabis_review_edit_tracking_001', 'cf001', 'cipa_compliance_001', 'fix_indie_reading_lists_privacy', 'indie_review_soft_delete_001', 'prr01_add_public_records', 'rr001_add_review_response_system', 'state001')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    pass

def downgrade() -> None:
    pass
