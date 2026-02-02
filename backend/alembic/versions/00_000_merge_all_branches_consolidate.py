"""Merge all 26 migration branches into single linear path.

This migration consolidates 26 migration heads from multiple separate branches
into a single linear migration path. All existing migrations are marked
as applied without re-running them.

Revision ID: 00_000_merge_all_branches_consolidate
Revises: Multiple heads (all 26 heads listed below)
Create Date: 2026-02-02 15:30:00.000000

This is a merge migration that marks the following as applied:
- 50d3b285a946
- add_card_expires_001
- add_database_subscriptions
- add_deleted_emails
- add_equipment_deposits_instructions
- add_external_resources_001
- add_marketing_communications
- add_multimedia_catalog_fields
- add_privacy_audit_tracking_reading_lists
- add_staff_picks
- add_streaming_services
- age001
- audit_immutability_001
- bm_add_agenda_published
- cannabis_review_edit_tracking_001
- cf001
- cipa_compliance_001
- fix_indie_reading_lists_privacy
- indie_review_soft_delete_001
- mb001
- od001
- onboard001
- patron_search_idx_001
- prr01_add_public_records
- rr001_add_review_response_system
- state001
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = '00_000_merge_all_branches_consolidate'
down_revision: Union[str, Sequence[str], None] = (
    '50d3b285a946',
    'add_card_expires_001',
    'add_database_subscriptions',
    'add_deleted_emails',
    'add_equipment_deposits_instructions',
    'add_external_resources_001',
    'add_marketing_communications',
    'add_multimedia_catalog_fields',
    'add_privacy_audit_tracking_reading_lists',
    'add_staff_picks',
    'add_streaming_services',
    'age001',
    'audit_immutability_001',
    'bm_add_agenda_published',
    'cannabis_review_edit_tracking_001',
    'cf001',
    'cipa_compliance_001',
    'fix_indie_reading_lists_privacy',
    'indie_review_soft_delete_001',
    'mb001',
    'od001',
    'onboard001',
    'patron_search_idx_001',
    'prr01_add_public_records',
    'rr001_add_review_response_system',
    'state001',
)
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Merge migration - no operations needed."""
    pass


def downgrade() -> None:
    """Merge migration - no operations needed."""
    pass
