#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Re-encrypt PII fields after encryption key rotation.

Usage:
    # Dry run (shows what would be updated):
    python scripts/reencrypt_pii.py --dry-run

    # Execute re-encryption:
    python scripts/reencrypt_pii.py --execute

Requires PII_ENCRYPTION_KEY (new) and PII_ENCRYPTION_KEY_PREVIOUS (old) to be set.

This script:
1. Connects to the database using the app's async engine.
2. Iterates over all User records with non-null phone, address, or email fields.
3. For each record, attempts to decrypt with the previous (old) key and
   re-encrypt with the current (new) key.
4. In dry-run mode, just counts records that need re-encryption.
5. In execute mode, updates records in batches of 100 with a commit after
   each batch.
6. Prints a summary of records processed, re-encrypted, already-current,
   and failed.
"""

import argparse
import asyncio
import logging
import re
import sys
from pathlib import Path

# Ensure the backend package is importable
backend_path = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_path))

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
)
logger = logging.getLogger(__name__)

BATCH_SIZE = 100

# PII columns on the User model that may contain encrypted data.
# Raw storage column names (descriptors would auto-decrypt; we need raw ciphertext).
PII_COLUMNS = [
    "_phone",
    "_emergency_contact_phone",
    "_estate_contact_phone",
    "_address",
    "_address_line1",
    "_address_line2",
    "_parental_consent_email",
    "_recovery_email",
]


async def reencrypt(dry_run: bool) -> None:
    """Run the re-encryption migration."""
    from cryptography.fernet import Fernet, InvalidToken

    from app.core.config import get_settings

    settings = get_settings()

    if not settings.pii_encryption_key:
        logger.error("PII_ENCRYPTION_KEY is not set. Cannot proceed.")
        sys.exit(1)

    if not settings.pii_encryption_key_previous:
        logger.error(
            "PII_ENCRYPTION_KEY_PREVIOUS is not set. "
            "Set it to the old key so existing data can be decrypted."
        )
        sys.exit(1)

    try:
        fernet_new = Fernet(settings.pii_encryption_key.encode())
    except Exception as e:
        logger.error("Invalid PII_ENCRYPTION_KEY: %s", e)
        sys.exit(1)

    try:
        fernet_old = Fernet(settings.pii_encryption_key_previous.encode())
    except Exception as e:
        logger.error("Invalid PII_ENCRYPTION_KEY_PREVIOUS: %s", e)
        sys.exit(1)

    # Import DB machinery after path setup
    from sqlalchemy import or_, select, update
    from sqlalchemy.ext.asyncio import AsyncSession

    from app.core.database import AsyncSessionLocal
    from app.models.user import User

    total_processed = 0
    total_reencrypted = 0
    total_already_current = 0
    total_failed = 0

    async with AsyncSessionLocal() as session:
        # Count total rows that have at least one PII column populated
        filters = or_(
            User._phone.isnot(None),
            User._address.isnot(None),
            User._address_line1.isnot(None),
            User._address_line2.isnot(None),
            User._recovery_email.isnot(None),
        )
        result = await session.execute(
            select(User).where(filters).order_by(User.id)
        )
        users = result.scalars().all()
        logger.info("Found %d user records with PII fields to inspect.", len(users))

        batch_updates: list[dict] = []

        for user in users:
            total_processed += 1
            record_changed = False
            record_failed = False
            updates: dict = {}

            for col in PII_COLUMNS:
                value = getattr(user, col, None)
                if value is None:
                    continue

                # 1. Try decrypting with the NEW key -- already current
                try:
                    fernet_new.decrypt(value.encode())
                    continue  # Already encrypted with the new key
                except (InvalidToken, Exception):
                    pass

                # 2. Try decrypting with the OLD key -- needs re-encryption
                try:
                    plaintext = fernet_old.decrypt(value.encode()).decode()
                    new_ciphertext = fernet_new.encrypt(plaintext.encode()).decode()
                    updates[col] = new_ciphertext
                    record_changed = True
                except (InvalidToken, Exception) as e:
                    logger.warning(
                        "User %d: failed to decrypt '%s' with either key: %s",
                        user.id,
                        col,
                        e,
                    )
                    record_failed = True

            # Populate phone_hash and phone_last4 from decrypted phone
            raw_phone = getattr(user, '_phone', None)
            if raw_phone:
                try:
                    plain_phone = fernet_new.decrypt(raw_phone.encode()).decode() if '_phone' not in updates else fernet_new.decrypt(updates['_phone'].encode()).decode()
                except Exception:
                    try:
                        plain_phone = fernet_old.decrypt(raw_phone.encode()).decode()
                    except Exception:
                        plain_phone = raw_phone  # Unencrypted legacy
                stripped = re.sub(r'\D', '', plain_phone)
                from app.core.encryption import hash_pii
                new_hash = hash_pii(stripped, field='phone')
                new_last4 = stripped[-4:] if len(stripped) >= 4 else stripped
                if user.phone_hash != new_hash or user.phone_last4 != new_last4:
                    updates['phone_hash'] = new_hash
                    updates['phone_last4'] = new_last4
                    record_changed = True

            if record_changed:
                total_reencrypted += 1
                if not dry_run:
                    batch_updates.append({"user_id": user.id, **updates})
            elif record_failed:
                total_failed += 1
            else:
                total_already_current += 1

            # Flush batch
            if not dry_run and len(batch_updates) >= BATCH_SIZE:
                await _flush_batch(session, batch_updates)
                batch_updates = []

        # Flush remaining
        if not dry_run and batch_updates:
            await _flush_batch(session, batch_updates)

    mode_label = "DRY RUN" if dry_run else "EXECUTED"
    logger.info("--- Re-encryption summary (%s) ---", mode_label)
    logger.info("  Total records inspected : %d", total_processed)
    logger.info("  Re-encrypted            : %d", total_reencrypted)
    logger.info("  Already on current key  : %d", total_already_current)
    logger.info("  Failed (undecryptable)  : %d", total_failed)

    if dry_run and total_reencrypted > 0:
        logger.info(
            "Run with --execute to apply re-encryption to %d records.",
            total_reencrypted,
        )


async def _flush_batch(
    session,
    batch_updates: list[dict],
) -> None:
    """Update a batch of user records and commit."""
    from sqlalchemy import update

    from app.models.user import User

    for entry in batch_updates:
        user_id = entry.pop("user_id")
        if entry:
            stmt = update(User).where(User.id == user_id).values(**entry)
            await session.execute(stmt)

    await session.commit()
    logger.info("  Committed batch of %d records.", len(batch_updates))


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Re-encrypt PII fields after encryption key rotation."
    )
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument(
        "--dry-run",
        action="store_true",
        help="Show what would be updated without making changes.",
    )
    group.add_argument(
        "--execute",
        action="store_true",
        help="Execute the re-encryption migration.",
    )
    args = parser.parse_args()

    asyncio.run(reencrypt(dry_run=args.dry_run))


if __name__ == "__main__":
    main()
