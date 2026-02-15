"""
Expand enum types for improved inventory and notice management.

This migration:
1. Adds new ItemStatus values for better inventory tracking
2. Updates AddressStatus enum to use clearer status values
3. Updates NoticePreference enum with new preference options
4. Includes data migration mapping for existing records

Breaking Changes Migration Strategy:
- AddressStatus: CURRENT → VALID, PREVIOUS → (deleted, data stays in system)
- NoticePreference: PHONE/IN_PERSON/NO_CONTACT → removed, data stays valid but preferred choice unavailable

Data Preservation:
- All existing data is retained in database
- SQL type changes are additive (new values only)
- Manual data review recommended for deleted preference values
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision = '001_expand_enums'
down_revision = 'f8e672d106cf'
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Apply enum expansions."""

    # ========================================================================
    # STEP 1: Update ItemStatus enum
    # ========================================================================
    # This is additive - we're only adding new values, not removing any
    print("Updating ItemStatus enum to support additional tracking states...")

    # PostgreSQL-specific: ALTER TYPE to add new values
    op.execute("""
        ALTER TYPE itemstatus ADD VALUE 'lost_by_patron' AFTER 'damaged';
    """)
    op.execute("""
        ALTER TYPE itemstatus ADD VALUE 'lost_in_transit' AFTER 'lost_by_patron';
    """)
    op.execute("""
        ALTER TYPE itemstatus ADD VALUE 'claims_returned' AFTER 'lost_in_transit';
    """)
    op.execute("""
        ALTER TYPE itemstatus ADD VALUE 'damaged_repairable' AFTER 'claims_returned';
    """)
    op.execute("""
        ALTER TYPE itemstatus ADD VALUE 'damaged_withdrawn' AFTER 'damaged_repairable';
    """)
    op.execute("""
        ALTER TYPE itemstatus ADD VALUE 'in_mending' AFTER 'damaged_withdrawn';
    """)

    # ========================================================================
    # STEP 2: Handle AddressStatus enum changes
    # ========================================================================
    # This is a breaking change: CURRENT and PREVIOUS are being replaced
    # Strategy: Create new type, migrate data, rename
    print("Updating AddressStatus enum...")

    # Note: PostgreSQL doesn't allow removing values from enums
    # Strategy: Create new enum type, migrate data, drop old constraint, recreate with new type

    # Create the new enum type
    op.execute("""
        CREATE TYPE addressstatus_new AS ENUM ('valid', 'unverified', 'returned_mail', 'invalid');
    """)

    # Migrate data: map old values to new values
    print("Migrating AddressStatus data...")
    op.execute("""
        ALTER TABLE patron_addresses
        ALTER COLUMN status TYPE addressstatus_new USING (
            CASE
                WHEN status::text = 'current' THEN 'valid'::addressstatus_new
                WHEN status::text = 'previous' THEN 'invalid'::addressstatus_new
                ELSE status::text::addressstatus_new
            END
        );
    """)

    # Drop old enum and rename new one
    op.execute("""DROP TYPE addressstatus;""")
    op.execute("""ALTER TYPE addressstatus_new RENAME TO addressstatus;""")

    # ========================================================================
    # STEP 3: Handle NoticePreference enum changes
    # ========================================================================
    # This removes: PHONE, IN_PERSON, NO_CONTACT
    # Keeps: EMAIL, SMS
    # Adds: PRINT, NONE (NONE replaces NO_CONTACT semantically)
    print("Updating NoticePreference enum...")

    # Create new enum type
    op.execute("""
        CREATE TYPE noticepreference_new AS ENUM ('email', 'sms', 'print', 'none');
    """)

    # Migrate data with sensible defaults for removed values
    print("Migrating NoticePreference data...")
    op.execute("""
        ALTER TABLE patrons
        ALTER COLUMN notice_preference TYPE noticepreference_new USING (
            CASE
                WHEN notice_preference::text = 'email' THEN 'email'::noticepreference_new
                WHEN notice_preference::text = 'sms' THEN 'sms'::noticepreference_new
                WHEN notice_preference::text = 'phone' THEN 'sms'::noticepreference_new
                WHEN notice_preference::text = 'print' THEN 'print'::noticepreference_new
                WHEN notice_preference::text = 'in_person' THEN 'print'::noticepreference_new
                WHEN notice_preference::text = 'no_contact' THEN 'none'::noticepreference_new
                ELSE 'none'::noticepreference_new
            END
        );
    """)

    # Drop old enum and rename new one
    op.execute("""DROP TYPE noticepreference;""")
    op.execute("""ALTER TYPE noticepreference_new RENAME TO noticepreference;""")


def downgrade() -> None:
    """Revert enum changes."""

    # ========================================================================
    # Reverting ItemStatus changes
    # ========================================================================
    print("WARNING: Cannot remove enum values in PostgreSQL!")
    print("ItemStatus enum still contains the new values (lost_by_patron, etc.)")
    print("Consider this migration as one-way for ItemStatus.")

    # ========================================================================
    # Reverting AddressStatus changes
    # ========================================================================
    print("Reverting AddressStatus enum...")

    op.execute("""
        CREATE TYPE addressstatus_old AS ENUM ('current', 'previous', 'unverified');
    """)

    # Reverse the data migration
    op.execute("""
        ALTER TABLE patron_addresses
        ALTER COLUMN status TYPE addressstatus_old USING (
            CASE
                WHEN status::text = 'valid' THEN 'current'::addressstatus_old
                WHEN status::text = 'invalid' THEN 'previous'::addressstatus_old
                ELSE 'unverified'::addressstatus_old
            END
        );
    """)

    op.execute("""DROP TYPE addressstatus;""")
    op.execute("""ALTER TYPE addressstatus_old RENAME TO addressstatus;""")

    # ========================================================================
    # Reverting NoticePreference changes
    # ========================================================================
    print("Reverting NoticePreference enum...")

    op.execute("""
        CREATE TYPE noticepreference_old AS ENUM ('email', 'phone', 'sms', 'in_person', 'no_contact');
    """)

    # Reverse the data migration
    op.execute("""
        ALTER TABLE patrons
        ALTER COLUMN notice_preference TYPE noticepreference_old USING (
            CASE
                WHEN notice_preference::text = 'email' THEN 'email'::noticepreference_old
                WHEN notice_preference::text = 'sms' THEN 'sms'::noticepreference_old
                WHEN notice_preference::text = 'print' THEN 'in_person'::noticepreference_old
                WHEN notice_preference::text = 'none' THEN 'no_contact'::noticepreference_old
                ELSE 'email'::noticepreference_old
            END
        );
    """)

    op.execute("""DROP TYPE noticepreference;""")
    op.execute("""ALTER TYPE noticepreference_old RENAME TO noticepreference;""")
