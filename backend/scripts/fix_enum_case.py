"""Post-seed enum case normalization.

Fixes the Python 3.12 str(StrEnum) bug where String(50) columns
get uppercase enum names instead of lowercase values. Runs on
every container start after seeds to catch any case mismatches.
"""
import asyncio
import logging

from sqlalchemy import text
from app.core.database import AsyncSessionLocal

logger = logging.getLogger(__name__)

# All known varchar columns that store enum values.
# Format: (table, column)
ENUM_VARCHAR_COLUMNS = [
    ("branches", "status"),
    ("branches", "branch_type"),
    ("branch_hours", "day_of_week"),
    ("branch_settings", "floating_type"),
    ("patron_purchase_requests", "status"),
    ("patron_purchase_requests", "material_type"),
    ("reference_questions", "question_type"),
    ("reference_questions", "contact_method"),
    ("selection_list_items", "priority"),
    ("selection_list_items", "source"),
    ("sms_delivery_log", "new_status"),
    ("sms_delivery_log", "previous_status"),
    ("pto_status_history", "new_status"),
    ("pto_status_history", "old_status"),
    ("visit_counts", "count_source"),
    ("donation_records", "material_type"),
    ("weeding_candidates", "crew_category"),
]


# Old→new enum value renames for indie ebook pipeline.
# Format: (table, column, old_value, new_value)
ENUM_RENAMES = [
    ("indie_ebooks", "submission_status", "ai_review", "automated_review"),
    ("indie_ebooks", "submission_status", "revision_requested", "returned"),
    ("indie_ebooks", "submission_status", "rejected", "declined"),
]


async def normalize_enum_case() -> int:
    """Lowercase all uppercase enum values in known varchar columns.

    Returns the total number of rows fixed.
    """
    total_fixed = 0
    async with AsyncSessionLocal() as session:
        for table, column in ENUM_VARCHAR_COLUMNS:
            try:
                result = await session.execute(
                    text(f'UPDATE "{table}" SET "{column}" = LOWER("{column}") '
                         f'WHERE "{column}" ~ \'^[A-Z][A-Z_]+$\'')
                )
                if result.rowcount > 0:
                    logger.warning(
                        "Enum case fix: %s.%s - fixed %d rows",
                        table, column, result.rowcount
                    )
                    total_fixed += result.rowcount
            except Exception as e:
                # Table might not exist yet, skip
                await session.rollback()
                logger.debug("Skipping %s.%s: %s", table, column, e)
                continue

        # Rename old enum values to new ones
        for table, column, old_val, new_val in ENUM_RENAMES:
            try:
                result = await session.execute(
                    text(f'UPDATE "{table}" SET "{column}" = :new_val '
                         f'WHERE "{column}" = :old_val'),
                    {"old_val": old_val, "new_val": new_val},
                )
                if result.rowcount > 0:
                    logger.warning(
                        "Enum rename: %s.%s '%s' → '%s' - migrated %d rows",
                        table, column, old_val, new_val, result.rowcount,
                    )
                    total_fixed += result.rowcount
            except Exception as e:
                await session.rollback()
                logger.debug("Skipping rename %s.%s %s→%s: %s",
                             table, column, old_val, new_val, e)
                continue

        await session.commit()
    return total_fixed


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    fixed = asyncio.run(normalize_enum_case())
    if fixed:
        print(f"Normalized {fixed} enum values to lowercase")
    else:
        print("All enum values already correct")
