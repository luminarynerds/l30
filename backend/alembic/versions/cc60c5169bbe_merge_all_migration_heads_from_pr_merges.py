"""
Merge all migration heads from PR merges

Revision ID: cc60c5169bbe
Revises: add_deleted_emails, add_equipment_lending, mb001, add_multimedia_catalog_fields, add_staff_picks, add_streaming_services, od001
Create Date: 2026-01-31 10:19:35.935683
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = 'cc60c5169bbe'
down_revision: Union[str, None] = 'cannabis_main_tables'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = ('add_deleted_emails', 'add_equipment_lending', 'mb001', 'add_multimedia_catalog_fields', 'add_staff_picks', 'add_streaming_services', 'od001')

def upgrade() -> None:
    pass

def downgrade() -> None:
    pass
