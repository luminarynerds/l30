#!/usr/bin/env python3
"""Seed lifecycle events for item copies to populate staff/lifecycle page."""

import asyncio
import sys
from pathlib import Path
from datetime import datetime, timedelta, timezone

sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import select, func
from app.core.database import AsyncSessionLocal
from app.core.config import get_settings
from app.models.lifecycle import ItemLifecycleEvent, LifecycleEventType
from app.models.inventory import ItemCopy

settings = get_settings()


async def seed_lifecycle():
    async with AsyncSessionLocal() as db:
        # Check existing count
        result = await db.execute(select(func.count(ItemLifecycleEvent.id)))
        existing = result.scalar()
        if existing > 10:
            print(f"Already have {existing} lifecycle events, skipping seed.")
            return 0

        # Get item copies
        result = await db.execute(select(ItemCopy).order_by(ItemCopy.id).limit(30))
        copies = result.scalars().all()
        print(f"Found {len(copies)} item copies to create lifecycle events for")

        # Staff IDs
        staff = [2, 3, 6, 7, 8]
        now = datetime.now(timezone.utc)
        events_added = 0

        for i, copy in enumerate(copies):
            base = now - timedelta(days=180 + (i * 7))

            # Core lifecycle: selection -> acquisition -> cataloging -> shelved
            core = [
                (LifecycleEventType.ORDERED, base + timedelta(days=5),
                 staff[2], "Purchase order submitted to Baker & Taylor"),
                (LifecycleEventType.RECEIVED, base + timedelta(days=14),
                 staff[3], "Received and unpacked, condition: new"),
                (LifecycleEventType.CATALOGING_STARTED, base + timedelta(days=15),
                 staff[4], "Cataloging in progress"),
                (LifecycleEventType.CATALOGED, base + timedelta(days=16),
                 staff[4], "MARC record created, call number assigned"),
                (LifecycleEventType.COPY_CREATED, base + timedelta(days=16),
                 staff[4], f"Physical copy processed, barcode {copy.barcode}"),
                (LifecycleEventType.SHELVED, base + timedelta(days=17),
                 staff[3], "Placed on shelf in general collection"),
            ]

            for evt_type, evt_time, staff_id, desc in core:
                db.add(ItemLifecycleEvent(
                    item_copy_id=copy.id,
                    event_type=evt_type,
                    description=desc,
                    event_metadata={},
                    performed_by_id=staff_id,
                    event_timestamp=evt_time,
                    created_at=evt_time,
                ))
                events_added += 1

            # First checkout cycle for most
            if i < 25:
                t1 = base + timedelta(days=20)
                db.add(ItemLifecycleEvent(
                    item_copy_id=copy.id,
                    event_type=LifecycleEventType.CHECKED_OUT,
                    description="Checked out to patron",
                    event_metadata={},
                    performed_by_id=staff[2],
                    event_timestamp=t1,
                    created_at=t1,
                ))
                t2 = t1 + timedelta(days=14)
                db.add(ItemLifecycleEvent(
                    item_copy_id=copy.id,
                    event_type=LifecycleEventType.RETURNED,
                    description="Returned on time",
                    event_metadata={},
                    performed_by_id=staff[3],
                    event_timestamp=t2,
                    created_at=t2,
                ))
                events_added += 2

            # Second checkout with hold for popular items
            if i < 15:
                t3 = base + timedelta(days=40)
                for evt_type, offset, sid, desc in [
                    (LifecycleEventType.HOLD_PLACED, 0, None, "Hold placed by patron"),
                    (LifecycleEventType.HOLD_FILLED, 1, staff[2], "Hold fulfilled, patron notified"),
                    (LifecycleEventType.CHECKED_OUT, 2, staff[3], "Checked out (hold pickup)"),
                    (LifecycleEventType.RETURNED, 16, staff[4], "Returned"),
                ]:
                    t = t3 + timedelta(days=offset)
                    db.add(ItemLifecycleEvent(
                        item_copy_id=copy.id,
                        event_type=evt_type,
                        description=desc,
                        event_metadata={},
                        performed_by_id=sid,
                        event_timestamp=t,
                        created_at=t,
                    ))
                    events_added += 1

            # Renewal for some
            if i in [1, 4, 8, 11, 14, 19]:
                t = base + timedelta(days=30)
                db.add(ItemLifecycleEvent(
                    item_copy_id=copy.id,
                    event_type=LifecycleEventType.RENEWED,
                    description="Renewed online by patron (1 of 2 renewals)",
                    event_metadata={"renewal_number": 1},
                    performed_by_id=None,
                    event_timestamp=t,
                    created_at=t,
                ))
                events_added += 1

            # Inventory for every 3rd copy
            if i % 3 == 0 and i < 20:
                t = base + timedelta(days=90)
                db.add(ItemLifecycleEvent(
                    item_copy_id=copy.id,
                    event_type=LifecycleEventType.INVENTORIED,
                    description="Verified during annual inventory",
                    event_metadata={"audit": "annual_2025"},
                    performed_by_id=staff[0],
                    event_timestamp=t,
                    created_at=t,
                ))
                events_added += 1

            # Damage + repair for a few
            if i in [2, 6, 11, 17]:
                t = base + timedelta(days=60)
                db.add(ItemLifecycleEvent(
                    item_copy_id=copy.id,
                    event_type=LifecycleEventType.DAMAGED,
                    description="Water damage to cover, pages warped",
                    event_metadata={"severity": "moderate"},
                    performed_by_id=staff[3],
                    event_timestamp=t,
                    created_at=t,
                ))
                t2 = t + timedelta(days=5)
                db.add(ItemLifecycleEvent(
                    item_copy_id=copy.id,
                    event_type=LifecycleEventType.REPAIRED,
                    description="Cover replaced, spine reinforced",
                    event_metadata={"cost": 4.50},
                    performed_by_id=staff[4],
                    event_timestamp=t2,
                    created_at=t2,
                ))
                events_added += 2

            # Transfer to Elmdale Branch
            if i in [4, 9, 14]:
                t = base + timedelta(days=100)
                db.add(ItemLifecycleEvent(
                    item_copy_id=copy.id,
                    event_type=LifecycleEventType.TRANSFERRED,
                    description=f"Transferred to {settings.library_short_name} Elmdale Branch",
                    event_metadata={"from": "Main Library", "to": "Elmdale Branch"},
                    performed_by_id=staff[0],
                    event_timestamp=t,
                    created_at=t,
                ))
                t2 = t + timedelta(days=2)
                db.add(ItemLifecycleEvent(
                    item_copy_id=copy.id,
                    event_type=LifecycleEventType.LOCATION_CHANGED,
                    description=f"Now shelved at {settings.library_short_name} Elmdale Branch",
                    event_metadata={"location": "Elmdale - Fiction"},
                    performed_by_id=staff[2],
                    event_timestamp=t2,
                    created_at=t2,
                ))
                events_added += 2

            # Missing item
            if i == 21:
                t = base + timedelta(days=70)
                db.add(ItemLifecycleEvent(
                    item_copy_id=copy.id,
                    event_type=LifecycleEventType.MISSING,
                    description="Not found during shelf read, marked missing",
                    event_metadata={},
                    performed_by_id=staff[0],
                    event_timestamp=t,
                    created_at=t,
                ))
                events_added += 1

            # Condition note
            if i in [0, 5, 10, 20, 25]:
                t = base + timedelta(days=120)
                db.add(ItemLifecycleEvent(
                    item_copy_id=copy.id,
                    event_type=LifecycleEventType.CONDITION_CHANGED,
                    description="Condition downgraded from Good to Fair due to normal wear",
                    event_metadata={"from": "good", "to": "fair"},
                    performed_by_id=staff[3],
                    event_timestamp=t,
                    created_at=t,
                ))
                events_added += 1

        await db.commit()

        result = await db.execute(select(func.count(ItemLifecycleEvent.id)))
        total = result.scalar()
        print(f"\nDone! Total lifecycle events: {total} (added {events_added})")
        return 0


if __name__ == "__main__":
    sys.exit(asyncio.run(seed_lifecycle()))
