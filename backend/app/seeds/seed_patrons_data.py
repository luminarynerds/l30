"""Seed realistic patron accounts with reading histories, holds, fines, and activity."""
import asyncio
import random
from datetime import datetime, timedelta, timezone, time
from app.core.database import AsyncSessionLocal
from app.core.security import hash_password
from app.models.user import User
from app.models.circulation import Checkout, Hold, CheckoutStatus, HoldStatus
from app.models.fine import Fine, FineType, FineStatus
from app.models.event_registration import EventRegistration
from sqlalchemy import text
from app.core.config import get_settings

settings = get_settings()

utc = timezone.utc
def past(days_ago): return datetime.now(utc) - timedelta(days=days_ago, hours=random.randint(0,12))
def future(days_ahead): return datetime.now(utc) + timedelta(days=days_ahead)

PATRON_HASH = hash_password("Patron@LSC2026!")

PATRONS = [
    ("Elena", "Vasquez", f"elena.vasquez@{settings.library_domain}", "PATRON"),
    ("Marcus", "Chen", f"marcus.chen@{settings.library_domain}", "PATRON"),
    ("Priya", "Sharma", f"priya.sharma@{settings.library_domain}", "PATRON"),
    ("Jamal", "Washington", f"jamal.washington@{settings.library_domain}", "PATRON"),
    ("Sophie", "Dubois", f"sophie.dubois@{settings.library_domain}", "PATRON"),
    ("Kenji", "Tanaka", f"kenji.tanaka@{settings.library_domain}", "PATRON"),
    ("Fatima", "Al-Rashid", f"fatima.alrashid@{settings.library_domain}", "PATRON"),
    ("Liam", "O'Brien", f"liam.obrien@{settings.library_domain}", "PATRON"),
    ("Anika", "Johansson", f"anika.johansson@{settings.library_domain}", "PATRON"),
    ("Diego", "Morales", f"diego.morales@{settings.library_domain}", "PATRON"),
    ("Nadia", "Petrov", f"nadia.petrov@{settings.library_domain}", "PATRON"),
    ("Owen", "Campbell", f"owen.campbell@{settings.library_domain}", "PATRON"),
    ("Mei", "Lin", f"mei.lin@{settings.library_domain}", "PATRON"),
    ("Theo", "Anderson", f"theo.anderson@{settings.library_domain}", "PATRON"),
    ("Zara", "Okafor", f"zara.okafor@{settings.library_domain}", "PATRON"),
    ("Riley", "MacPherson", f"riley.macpherson@{settings.library_domain}", "PATRON"),
    ("Yuki", "Sato", f"yuki.sato@{settings.library_domain}", "CHILD"),
    ("Finn", "O'Brien", f"finn.obrien@{settings.library_domain}", "CHILD"),
    ("Amara", "Washington", f"amara.washington@{settings.library_domain}", "CHILD"),
    ("Noah", "Dubois", f"noah.dubois@{settings.library_domain}", "CHILD"),
]

async def seed_patrons():
    async with AsyncSessionLocal() as session:
        # Check if already seeded
        result = await session.execute(text("SELECT count(*) FROM users"))
        if result.scalar() > 20:
            print("Extra patrons already seeded, skipping user creation")
            new_patron_ids = []
            r = await session.execute(text("SELECT id FROM users WHERE role = 'PATRON' OR role = 'CHILD'"))
            all_patron_ids = [row[0] for row in r.fetchall()]
        else:
            print("Creating 20 new patron accounts...")
            new_users = []
            for first, last, email, role in PATRONS:
                user = User(
                    email=email, first_name=first, last_name=last,
                    role=role, password_hash=PATRON_HASH,
                    is_active=True, email_verified=True,
                )
                user.created_at = past(random.randint(30, 700))
                session.add(user)
                new_users.append(user)
            await session.flush()
            new_patron_ids = [u.id for u in new_users]
            print(f"  Created {len(new_users)} patrons (IDs: {new_patron_ids[0]}-{new_patron_ids[-1]})")

            r = await session.execute(text("SELECT id FROM users WHERE role = 'PATRON' OR role = 'CHILD'"))
            all_patron_ids = [row[0] for row in r.fetchall()]

        # Get catalog items
        items_r = await session.execute(text("SELECT id FROM catalog_items"))
        all_item_ids = [r[0] for r in items_r.fetchall()]

        books_r = await session.execute(text("SELECT id FROM catalog_items WHERE item_type = 'book'"))
        book_ids = [r[0] for r in books_r.fetchall()]

        branches_r = await session.execute(text("SELECT id FROM branches"))
        branch_ids = [r[0] for r in branches_r.fetchall()]

        events_r = await session.execute(text("SELECT id FROM events"))
        event_ids = [r[0] for r in events_r.fetchall()]

        # === MORE CHECKOUT HISTORY ===
        print("Creating checkout history...")
        existing_checkouts = await session.execute(text("SELECT count(*) FROM checkouts"))
        if existing_checkouts.scalar() < 100:
            for _ in range(80):
                days_ago = random.randint(14, 900)
                patron_id = random.choice(all_patron_ids)
                item_id = random.choice(all_item_ids)
                checkout_date = past(days_ago)
                due = checkout_date + timedelta(days=21)
                returned = checkout_date + timedelta(days=random.randint(3, 28))

                co = Checkout(
                    user_id=patron_id,
                    item_id=item_id,
                    checked_out_at=checkout_date,
                    due_date=due,
                    returned_at=returned,
                    status=CheckoutStatus.returned,
                )
                session.add(co)
            print("  Added 80 historical checkouts")

        # === MORE HOLDS ===
        print("Creating holds...")
        existing_holds = await session.execute(text("SELECT count(*) FROM holds"))
        if existing_holds.scalar() < 15 and branch_ids:
            # Active holds
            for _ in range(8):
                h = Hold(
                    user_id=random.choice(all_patron_ids),
                    item_id=random.choice(book_ids),
                    status=random.choice([HoldStatus.pending, HoldStatus.ready]),
                    position=random.randint(1, 5),
                    pickup_location_id=random.choice(branch_ids),
                )
                h.created_at = past(random.randint(1, 20))
                session.add(h)
            # Fulfilled holds
            for _ in range(10):
                h = Hold(
                    user_id=random.choice(all_patron_ids),
                    item_id=random.choice(book_ids),
                    status=HoldStatus.fulfilled,
                    position=1,
                    pickup_location_id=random.choice(branch_ids),
                )
                h.created_at = past(random.randint(30, 300))
                session.add(h)
            print("  Added 18 holds (8 active, 10 fulfilled)")

        # === MORE FINES ===
        print("Creating fines...")
        existing_fines = await session.execute(text("SELECT count(*) FROM fines"))
        if existing_fines.scalar() < 20:
            # Unpaid fines
            for _ in range(5):
                fine = Fine(
                    user_id=random.choice(all_patron_ids),
                    amount=round(random.uniform(0.50, 12.00), 2),
                    fine_type=FineType.overdue,
                    status=FineStatus.unpaid,
                    description="Overdue materials fee",
                )
                fine.created_at = past(random.randint(3, 45))
                session.add(fine)
            # Paid fines
            for _ in range(12):
                paid_date = past(random.randint(10, 400))
                fine = Fine(
                    user_id=random.choice(all_patron_ids),
                    amount=round(random.uniform(0.25, 8.00), 2),
                    fine_type=random.choice([FineType.overdue, FineType.lost_item]),
                    status=FineStatus.paid,
                    description=random.choice(["Overdue materials fee", "Lost item replacement fee"]),
                    paid_at=paid_date,
                )
                fine.created_at = paid_date - timedelta(days=random.randint(5, 30))
                session.add(fine)
            # Waived fines
            for _ in range(3):
                fine = Fine(
                    user_id=random.choice(all_patron_ids),
                    amount=round(random.uniform(1.00, 20.00), 2),
                    fine_type=FineType.damaged_item,
                    status=FineStatus.waived,
                    description="Damaged item - waived per policy",
                    waived_at=past(random.randint(30, 200)),
                )
                fine.created_at = past(random.randint(60, 300))
                session.add(fine)
            print("  Added 20 fines (5 unpaid, 12 paid, 3 waived)")

        # === EVENT REGISTRATIONS ===
        print("Creating event registrations...")
        existing_regs = await session.execute(text("SELECT count(*) FROM event_registrations"))
        if existing_regs.scalar() < 150 and event_ids:
            users_r = await session.execute(text("SELECT id, first_name, last_name, email FROM users WHERE role IN ('PATRON','CHILD')"))
            patrons_info = users_r.fetchall()
            for _ in range(40):
                patron = random.choice(patrons_info)
                reg = EventRegistration(
                    event_id=random.choice(event_ids),
                    patron_name=f"{patron[1]} {patron[2]}",
                    patron_email=patron[3],
                )
                reg.created_at = past(random.randint(1, 60))
                session.add(reg)
            print("  Added 40 event registrations")

        # === ROOM RESERVATIONS ===
        print("Creating room reservations...")
        from app.models.room import RoomReservation, ReservationStatus
        rooms_r = await session.execute(text("SELECT id, capacity FROM rooms"))
        rooms = rooms_r.fetchall()
        existing_res = await session.execute(text("SELECT count(*) FROM room_reservations"))
        if existing_res.scalar() < 50 and rooms:
            for _ in range(20):
                days_ago = random.randint(1, 300)
                room = random.choice(rooms)
                hour = random.randint(9, 17)
                start = past(days_ago).replace(hour=hour, minute=0, second=0)
                end = start + timedelta(hours=random.randint(1, 3))
                res = RoomReservation(
                    room_id=room[0],
                    patron_id=random.choice(all_patron_ids),
                    start_time=start, end_time=end,
                    status=ReservationStatus.completed,
                    purpose=random.choice([
                        "Study group", "Tutoring session", "Job interview prep",
                        "Book club meeting", "Homework help", "Small business planning",
                        "Language exchange", "Writing group", "Community organizing",
                        "Tax preparation", "Resume workshop", "College application help"
                    ]),
                    attendee_count=random.randint(1, min(6, room[1])),
                )
                session.add(res)
            print("  Added 20 room reservations")

        await session.commit()

        # Final counts
        print("\n=== Final counts ===")
        for table in ["users", "checkouts", "holds", "fines", "event_registrations", "room_reservations"]:
            r = await session.execute(text(f"SELECT count(*) FROM {table}"))
            print(f"  {table}: {r.scalar()}")

asyncio.run(seed_patrons())
