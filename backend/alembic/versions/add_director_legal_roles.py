"""
Add DIRECTOR and LEGAL roles and law_enforcement_access permission

This migration:
1. Adds DIRECTOR and LEGAL values to the userrole enum
2. Creates the law_enforcement_access permission
3. Assigns the permission to DIRECTOR and LEGAL roles

Revision ID: le02_add_director_legal_roles
Revises: le01_add_law_enforcement
Create Date: 2026-01-29 11:00:00.000000
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'le02_add_director_legal_roles'
down_revision: Union[str, None] = 'le01_add_law_enforcement'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add new values to the userrole enum
    # PostgreSQL requires ALTER TYPE to add enum values
    op.execute("ALTER TYPE userrole ADD VALUE IF NOT EXISTS 'DIRECTOR'")
    op.execute("ALTER TYPE userrole ADD VALUE IF NOT EXISTS 'LEGAL'")

    # Insert the law_enforcement_access permission
    op.execute("""
        INSERT INTO permissions (code, name, description, category)
        VALUES (
            'law_enforcement_access',
            'Law Enforcement Request Access',
            'Access to view and manage law enforcement requests for patron data. This is a highly sensitive permission that should only be granted to authorized personnel (Director, Legal counsel).',
            'compliance'
        )
        ON CONFLICT (code) DO NOTHING
    """)

    # Get the permission ID and assign it to DIRECTOR and LEGAL roles
    # We use a DO block to handle this atomically
    op.execute("""
        DO $$
        DECLARE
            perm_id INTEGER;
        BEGIN
            -- Get the permission ID
            SELECT id INTO perm_id FROM permissions WHERE code = 'law_enforcement_access';

            IF perm_id IS NOT NULL THEN
                -- Assign to DIRECTOR role
                INSERT INTO role_permissions (role, permission_id)
                VALUES ('DIRECTOR', perm_id)
                ON CONFLICT DO NOTHING;

                -- Assign to LEGAL role
                INSERT INTO role_permissions (role, permission_id)
                VALUES ('LEGAL', perm_id)
                ON CONFLICT DO NOTHING;

                -- Also assign to SUPER_ADMIN and ADMIN for completeness
                INSERT INTO role_permissions (role, permission_id)
                VALUES ('SUPER_ADMIN', perm_id)
                ON CONFLICT DO NOTHING;

                INSERT INTO role_permissions (role, permission_id)
                VALUES ('ADMIN', perm_id)
                ON CONFLICT DO NOTHING;
            END IF;
        END $$;
    """)

    # Create role settings for DIRECTOR and LEGAL roles
    # These are administrative roles with full access
    op.execute("""
        INSERT INTO role_settings (
            role, max_checkouts, max_holds, max_renewals,
            checkout_duration_days, hold_duration_days,
            max_fine_amount, fine_exempt,
            use_reading_minutes, minutes_per_day_overdue, max_reading_minutes_owed,
            can_use_digital_resources, can_access_adult_content,
            can_book_meeting_rooms, can_use_3d_printer,
            requires_guardian, home_delivery_eligible
        )
        VALUES
        (
            'DIRECTOR', 50, 25, 5,
            42, 14,
            0, true,
            false, 0, 0,
            true, true,
            true, true,
            false, false
        ),
        (
            'LEGAL', 25, 10, 3,
            28, 7,
            0, true,
            false, 0, 0,
            true, true,
            true, false,
            false, false
        )
        ON CONFLICT (role) DO NOTHING
    """)


def downgrade() -> None:
    # Remove role settings for DIRECTOR and LEGAL
    op.execute("DELETE FROM role_settings WHERE role IN ('DIRECTOR', 'LEGAL')")

    # Remove role permissions for law_enforcement_access
    op.execute("""
        DELETE FROM role_permissions
        WHERE permission_id = (SELECT id FROM permissions WHERE code = 'law_enforcement_access')
    """)

    # Remove the permission
    op.execute("DELETE FROM permissions WHERE code = 'law_enforcement_access'")

    # Note: PostgreSQL does not support removing enum values easily
    # The DIRECTOR and LEGAL enum values will remain but won't be used
    # To fully remove them would require recreating the enum type,
    # which is complex and risky in production
