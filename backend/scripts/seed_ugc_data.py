#!/usr/bin/env python3
"""
Seed UGC (User Generated Content) Data for LSC Library System

Seeds comprehensive UGC demo data including:
- Event reviews (ratings 1-5, various moderation statuses)
- Review responses from staff
- Content flags (pending, resolved, dismissed)
- Reading lists (public, private, shared via token)
- Moderation queue items (pending reviews + pending flags)

PHASE 8: UGC & Moderation
Run after Phase 7 (staff & events) so that events, users, and catalog items exist.
"""
import asyncio
import json
import os
import sys
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+asyncpg://lsc:MIGn7nVocgKpOgiZ0Lo81gS-OJ1VfE_n@database:5432/lsc_library",
)
engine = create_async_engine(DATABASE_URL)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

NOW = datetime.now(timezone.utc)


# =============================================================================
# Event Reviews - various ratings and moderation statuses
# =============================================================================
EVENT_REVIEWS = [
    # Approved reviews with various ratings
    {
        "patron_email": "patron.reader@littleschitt.com",
        "rating": 5,
        "comment": "The Neurodivergent Book Club was amazing! Devon Price's book really resonated with me and the discussion was so validating. Marlene facilitated beautifully.",
        "moderation_status": "APPROVED",
        "moderated_by": "staff@littleschitt.com",
        "event_title": "Neurodivergent Book Club: Unmasking Autism Discussion",
    },
    {
        "patron_email": "patron.active@littleschitt.com",
        "rating": 4,
        "comment": "Great discussion but the room was a bit warm. Would love if they kept the temperature a little lower for sensory comfort. Content was excellent though!",
        "moderation_status": "APPROVED",
        "moderated_by": "staff@littleschitt.com",
        "event_title": "Neurodivergent Book Club: Unmasking Autism Discussion",
    },
    {
        "patron_email": "guardian@littleschitt.com",
        "rating": 5,
        "comment": "Donna Fay's cookies are legendary! My kids loved the double chocolate chip. The community vibe at Elmdale is unmatched.",
        "moderation_status": "APPROVED",
        "moderated_by": "staff.main@littleschitt.com",
        "event_title": "Friday Cookie Social @ Elmdale",
    },
    {
        "patron_email": "patron.reader@littleschitt.com",
        "rating": 3,
        "comment": "Decent workshop but moved a bit fast for true beginners. I think they assumed some prior knowledge of AI. Good handouts though.",
        "moderation_status": "APPROVED",
        "moderated_by": "staff@littleschitt.com",
        "event_title": "Tech Help Tuesday: AI Literacy",
    },
    {
        "patron_email": "patron.active@littleschitt.com",
        "rating": 5,
        "comment": "My daughter absolutely loved the sensory-friendly story time! The dim lights and calm atmosphere made it possible for her to enjoy the full session. Thank you so much.",
        "moderation_status": "APPROVED",
        "moderated_by": "staff.main@littleschitt.com",
        "event_title": "Story Time: Sensory-Friendly Session",
    },
    {
        "patron_email": "guardian@littleschitt.com",
        "rating": 4,
        "comment": "Fun evening! We played Wingspan and the staff were really helpful explaining the rules. Only wish it ran a bit later.",
        "moderation_status": "APPROVED",
        "moderated_by": "staff@littleschitt.com",
        "event_title": "Board Game Night",
    },
    {
        "patron_email": "patron.reader@littleschitt.com",
        "rating": 2,
        "comment": "The writers circle felt a bit cliquey. Hard to break in as a new member. The feedback wasn't very constructive for beginners.",
        "moderation_status": "APPROVED",
        "moderated_by": "staff@littleschitt.com",
        "event_title": "Writers Circle",
    },
    {
        "patron_email": "patron.active@littleschitt.com",
        "rating": 1,
        "comment": "Very disappointing. The AI class was mostly just reading slides. No hands-on practice despite the description promising it. Felt like a waste of time.",
        "moderation_status": "APPROVED",
        "moderated_by": "staff.main@littleschitt.com",
        "event_title": "AI Tools Class: Introduction to ChatGPT",
    },
    # Pending reviews (awaiting moderation)
    {
        "patron_email": "patron.active@littleschitt.com",
        "rating": 4,
        "comment": "The sports card meetup was great for trading! Met some serious collectors. Would be nice to have display cases or tables for showing cards.",
        "moderation_status": "PENDING",
        "moderated_by": None,
        "event_title": "Sports Cards Collectors Meetup",
    },
    {
        "patron_email": "guardian@littleschitt.com",
        "rating": 5,
        "comment": "The WNBA watch party was incredible! Great energy in the room. The library providing snacks was a nice touch. Can we make this a regular thing?",
        "moderation_status": "PENDING",
        "moderated_by": None,
        "event_title": "WNBA Watch Party: Championship Game",
    },
    {
        "patron_email": "patron.reader@littleschitt.com",
        "rating": 3,
        "comment": "Informative workshop on card grading but would have liked more hands-on practice with actual grading tools. The PSA standards explanation was helpful.",
        "moderation_status": "PENDING",
        "moderated_by": None,
        "event_title": "Sports Card Grading Workshop",
    },
    # Rejected review
    {
        "patron_email": "patron.active@littleschitt.com",
        "rating": 1,
        "comment": "TERRIBLE!! This library is going downhill. Everything is woke garbage now. Fire the director!!",
        "moderation_status": "REJECTED",
        "moderated_by": "staff@littleschitt.com",
        "moderation_reason": "Rejected: Contains personal attacks against staff and does not provide constructive feedback about the event.",
        "event_title": "Writers Circle",
    },
    # Flagged/reported review (approved but later flagged)
    {
        "patron_email": "patron.reader@littleschitt.com",
        "rating": 2,
        "comment": "BUY DISCOUNT SUPPLEMENTS at healthpills.example.com!!! Best prices guaranteed. Use code LIBRARY20 for 20% off your first order!!!",
        "moderation_status": "PENDING",
        "moderated_by": None,
        "is_removed": 1,
        "removal_reason": "Spam content detected - promotional material unrelated to event",
        "removed_by": "staff@littleschitt.com",
        "event_title": "Board Game Night",
    },
    {
        "patron_email": "patron.active@littleschitt.com",
        "rating": 1,
        "comment": "THIS EVENT WAS THE WORST THING I HAVE EVER ATTENDED!!!! COMPLETELY USELESS!!!! DON'T WASTE YOUR TIME!!!!",
        "moderation_status": "PENDING",
        "moderated_by": None,
        "event_title": "AI Tools Class: Building Custom GPTs",
    },
]


# =============================================================================
# Content Flags - pending, resolved, dismissed
# =============================================================================
CONTENT_FLAGS = [
    # Pending flags (in moderation queue)
    {
        "review_index": 12,  # Spam review
        "review_type": "event_review",
        "flag_type": "SPAM",
        "confidence_score": 95,
        "status": "PENDING",
        "analysis_details": {
            "spam_indicators": ["URL detected", "promotional language", "discount code"],
            "spam_score": 95,
            "recommendation": "High confidence spam. Review contains external URL, promotional language, and discount code."
        },
    },
    {
        "review_index": 13,  # Excessive caps review
        "review_type": "event_review",
        "flag_type": "EXCESSIVE_CAPS",
        "confidence_score": 88,
        "status": "PENDING",
        "analysis_details": {
            "caps_percentage": 85,
            "exclamation_count": 12,
            "recommendation": "High capitalization and punctuation intensity suggests aggressive content."
        },
    },
    {
        "review_index": 11,  # Rejected hateful review
        "review_type": "event_review",
        "flag_type": "HATE_SPEECH",
        "confidence_score": 78,
        "status": "PENDING",
        "analysis_details": {
            "aggressive_patterns": ["personal attack", "demand for termination"],
            "hate_speech_score": 78,
            "recommendation": "Review contains personal attacks against staff members."
        },
    },
    # Resolved flags
    {
        "review_index": 6,  # The cliquey writers circle review
        "review_type": "event_review",
        "flag_type": "OFF_TOPIC",
        "confidence_score": 45,
        "status": "RESOLVED",
        "resolved_by": "staff@littleschitt.com",
        "resolution_notes": "Review is legitimate negative feedback about the event atmosphere. Not off-topic.",
        "is_correct_flag": False,
        "staff_feedback": "Low confidence flag on legitimate criticism. Model should learn to distinguish constructive negative feedback from off-topic content.",
    },
    {
        "review_index": 7,  # The negative AI class review
        "review_type": "event_review",
        "flag_type": "SUSPICIOUS_PATTERN",
        "confidence_score": 52,
        "status": "RESOLVED",
        "resolved_by": "staff.main@littleschitt.com",
        "resolution_notes": "Genuine patron feedback. Harsh but fair criticism of the workshop content delivery.",
        "is_correct_flag": False,
        "staff_feedback": "Model flagged strong negative sentiment as suspicious. Needs tuning to accept legitimate low ratings.",
    },
    # Dismissed (false positive) flags
    {
        "review_index": 0,  # The great 5-star book club review
        "review_type": "event_review",
        "flag_type": "DUPLICATE",
        "confidence_score": 40,
        "status": "FALSE_POSITIVE",
        "resolved_by": "staff@littleschitt.com",
        "resolution_notes": "Not a duplicate. Patron attended the event and left a unique review. Similar sentiment to another review but different content.",
        "is_correct_flag": False,
        "staff_feedback": "False positive: two positive reviews about the same event are not duplicates.",
    },
    {
        "review_index": 4,  # The sensory-friendly story time review
        "review_type": "event_review",
        "flag_type": "SUSPICIOUS_PATTERN",
        "confidence_score": 35,
        "status": "FALSE_POSITIVE",
        "resolved_by": "staff.main@littleschitt.com",
        "resolution_notes": "Genuine, heartfelt review from a parent. The emotional language triggered the suspicious pattern detector incorrectly.",
        "is_correct_flag": False,
        "staff_feedback": "Emotional/grateful language in reviews should not be flagged as suspicious. Adjust sensitivity for positive sentiment patterns.",
    },
]


# =============================================================================
# Review Responses from Staff
# =============================================================================
REVIEW_RESPONSES = [
    # Staff response to the book club review
    {
        "review_index": 0,
        "author_email": "staff@littleschitt.com",
        "content": "Thank you so much for your kind words! We're thrilled the discussion resonated with you. Marlene puts a lot of thought into creating a welcoming space. We meet monthly - hope to see you at the next one!",
        "is_staff_response": True,
        "moderation_status": "APPROVED",
        "moderated_by_email": "staff.main@littleschitt.com",
    },
    # Staff response to the warm room feedback
    {
        "review_index": 1,
        "author_email": "staff.main@littleschitt.com",
        "content": "Thank you for the feedback about the room temperature! We've noted this and will adjust the thermostat for future meetings. Sensory comfort is a priority for us. Glad you enjoyed the content!",
        "is_staff_response": True,
        "moderation_status": "APPROVED",
        "moderated_by_email": "staff@littleschitt.com",
    },
    # Staff response to the negative writers circle review
    {
        "review_index": 6,
        "author_email": "staff@littleschitt.com",
        "content": "We're sorry to hear about your experience. We want the Writers Circle to be welcoming to everyone. We're implementing a new onboarding process for newcomers and revising our feedback guidelines. Please consider giving us another try!",
        "is_staff_response": True,
        "moderation_status": "APPROVED",
        "moderated_by_email": "staff.main@littleschitt.com",
    },
    # Staff response to the disappointing AI class review
    {
        "review_index": 7,
        "author_email": "staff.main@littleschitt.com",
        "content": "We appreciate your honest feedback. You're right that hands-on practice is essential. We've restructured the next session to be 70% hands-on with computers provided. We hope you'll give us another chance.",
        "is_staff_response": True,
        "moderation_status": "APPROVED",
        "moderated_by_email": "staff@littleschitt.com",
    },
    # Pending staff response (awaiting moderation)
    {
        "review_index": 3,
        "author_email": "staff@littleschitt.com",
        "content": "Thank you for the feedback! We've heard from several attendees that the pace was a bit fast. For next month's session, we're splitting into Beginner and Intermediate tracks. Stay tuned for details!",
        "is_staff_response": True,
        "moderation_status": "PENDING",
        "moderated_by_email": None,
    },
]


# =============================================================================
# Reading Lists - public, private, shared
# =============================================================================
READING_LISTS = [
    # Public reading list
    {
        "patron_email": "patron.reader@littleschitt.com",
        "name": "Neurodivergent Must-Reads",
        "description": "My favorite books on neurodiversity - understanding and celebrating different minds",
        "is_public": True,
        "share_token": uuid.uuid4().hex[:32],
        "item_titles": [
            "Unmasking Autism",
            "A Different Kind of Normal",
            "A Kind of Spark",
            "How to Keep House While Drowning",
        ],
    },
    # Public reading list
    {
        "patron_email": "patron.active@littleschitt.com",
        "name": "2026 Reading Challenge",
        "description": "Trying to read 52 books this year! Tracking my progress here.",
        "is_public": True,
        "share_token": uuid.uuid4().hex[:32],
        "item_titles": [
            "The Ministry of Time",
            "All Fours",
            "The Women",
            "The Housemaid",
            "The Wager",
            "The Anxious Generation",
        ],
    },
    # Private reading list
    {
        "patron_email": "patron.reader@littleschitt.com",
        "name": "Books That Changed My Life",
        "description": "Personal collection - these shaped who I am",
        "is_public": False,
        "share_token": None,
        "item_titles": [
            "The Carrying",
            "The Serviceberry",
            "Gender Queer",
            "The Magic Fish",
        ],
    },
    # Private reading list
    {
        "patron_email": "guardian@littleschitt.com",
        "name": "For the Kids - To Review",
        "description": "Books I want to preview before my kids read them",
        "is_public": False,
        "share_token": None,
        "item_titles": [
            "A Kind of Spark",
            "The Poet X",
            "The Marrow Thieves",
        ],
    },
    # Shared list (public with share token and share_count)
    {
        "patron_email": "patron.active@littleschitt.com",
        "name": "Local Book Club Picks - Spring 2026",
        "description": "Our neighborhood book club selections. Join us at Elmdale every other Thursday!",
        "is_public": True,
        "share_token": uuid.uuid4().hex[:32],
        "share_count": 12,
        "item_titles": [
            "The Ministry of Time",
            "The Serviceberry",
            "Tomorrow, and Tomorrow, and Tomorrow",
            "The Pull of the Stars",
            "Salt, Fat, Acid, Heat",
        ],
    },
    # Shared list (public with active sharing)
    {
        "patron_email": "patron.reader@littleschitt.com",
        "name": "Staff Picks - Marlene's Favorites",
        "description": "Library Director Marlene's recommendations for this season",
        "is_public": True,
        "share_token": uuid.uuid4().hex[:32],
        "share_count": 27,
        "item_titles": [
            "The Strangest Thing",
            "Demon Copperhead",
            "The Age of AI",
            "The Carrying",
            "The Pull of the Stars",
        ],
    },
]


async def seed_ugc_data():
    """Seed all UGC data: reviews, flags, responses, reading lists."""
    print("=" * 70)
    print("  LSC UGC Seed Data - Reviews, Flags, Responses, Reading Lists")
    print("=" * 70)

    async with async_session() as session:
        # =====================================================================
        # 1. Seed Event Reviews
        # =====================================================================
        print("\n--- Seeding Event Reviews ---")
        review_ids = []
        reviews_added = 0

        # Check if reviews already exist
        r = await session.execute(text("SELECT COUNT(*) FROM event_reviews"))
        existing_count = r.scalar() or 0
        if existing_count > 0:
            print(f"  Event reviews already exist ({existing_count} found), skipping")
            # Fetch existing IDs for flags/responses
            r = await session.execute(text("SELECT id FROM event_reviews ORDER BY id"))
            review_ids = [row[0] for row in r.fetchall()]
        else:
            for review_data in EVENT_REVIEWS:
                # Look up event_id by title
                r = await session.execute(
                    text("SELECT id FROM events WHERE title = :t"),
                    {"t": review_data["event_title"]},
                )
                event_row = r.fetchone()
                if not event_row:
                    print(f"  WARNING: Event '{review_data['event_title']}' not found, skipping review")
                    review_ids.append(None)
                    continue

                event_id = event_row[0]
                is_removed = review_data.get("is_removed", 0)
                removal_reason = review_data.get("removal_reason")
                removed_by = review_data.get("removed_by")
                moderation_reason = review_data.get("moderation_reason")
                moderated_at = NOW - timedelta(hours=2) if review_data["moderated_by"] else None

                await session.execute(
                    text("""
                        INSERT INTO event_reviews
                            (event_id, patron_email, rating, comment,
                             moderation_status, moderated_by, moderated_at, moderation_reason,
                             is_removed, removal_reason, removed_by, removed_at,
                             created_at)
                        VALUES
                            (:eid, :email, :rating, :comment,
                             :mod_status, :mod_by, :mod_at, :mod_reason,
                             :is_removed, :removal_reason, :removed_by, :removed_at,
                             :created_at)
                    """),
                    {
                        "eid": event_id,
                        "email": review_data["patron_email"],
                        "rating": review_data["rating"],
                        "comment": review_data["comment"],
                        "mod_status": review_data["moderation_status"],
                        "mod_by": review_data["moderated_by"],
                        "mod_at": moderated_at,
                        "mod_reason": moderation_reason,
                        "is_removed": is_removed,
                        "removal_reason": removal_reason,
                        "removed_by": removed_by,
                        "removed_at": NOW - timedelta(hours=1) if is_removed else None,
                        "created_at": NOW - timedelta(days=reviews_added, hours=3),
                    },
                )
                reviews_added += 1

            await session.commit()

            # Fetch the newly created review IDs
            r = await session.execute(text("SELECT id FROM event_reviews ORDER BY id"))
            review_ids = [row[0] for row in r.fetchall()]
            print(f"  Added {reviews_added} event reviews")
            print("    - Ratings: 1-star(1), 2-star(2), 3-star(2), 4-star(3), 5-star(3)")
            print("    - APPROVED: 8, PENDING: 5, REJECTED: 1")
            print("    - Flagged/removed: 1")

        # =====================================================================
        # 2. Seed Content Flags
        # =====================================================================
        print("\n--- Seeding Content Flags ---")
        flags_added = 0

        r = await session.execute(text("SELECT COUNT(*) FROM content_flags"))
        existing_flags = r.scalar() or 0
        if existing_flags > 0:
            print(f"  Content flags already exist ({existing_flags} found), skipping")
        else:
            for flag_data in CONTENT_FLAGS:
                review_idx = flag_data["review_index"]
                if review_idx >= len(review_ids) or review_ids[review_idx] is None:
                    print(f"  WARNING: Review index {review_idx} not available, skipping flag")
                    continue

                review_id = review_ids[review_idx]
                resolved_at = NOW - timedelta(hours=1) if flag_data["status"] != "PENDING" else None

                await session.execute(
                    text("""
                        INSERT INTO content_flags
                            (review_id, review_type, flag_type, confidence_score,
                             analysis_details, status, resolved_by, resolved_at,
                             resolution_notes, is_correct_flag, staff_feedback,
                             created_at)
                        VALUES
                            (:review_id, :review_type, :flag_type, :confidence,
                             :details::jsonb, :status, :resolved_by, :resolved_at,
                             :resolution_notes, :is_correct, :feedback,
                             :created_at)
                    """),
                    {
                        "review_id": review_id,
                        "review_type": flag_data["review_type"],
                        "flag_type": flag_data["flag_type"],
                        "confidence": flag_data["confidence_score"],
                        "details": json.dumps(flag_data["analysis_details"]),
                        "status": flag_data["status"],
                        "resolved_by": flag_data.get("resolved_by"),
                        "resolved_at": resolved_at,
                        "resolution_notes": flag_data.get("resolution_notes"),
                        "is_correct": flag_data.get("is_correct_flag"),
                        "feedback": flag_data.get("staff_feedback"),
                        "created_at": NOW - timedelta(days=flags_added, hours=2),
                    },
                )
                flags_added += 1

            await session.commit()
            print(f"  Added {flags_added} content flags")
            print("    - PENDING: 3 (in moderation queue)")
            print("    - RESOLVED: 2")
            print("    - FALSE_POSITIVE (dismissed): 2")

        # =====================================================================
        # 3. Seed Review Responses from Staff
        # =====================================================================
        print("\n--- Seeding Review Responses from Staff ---")
        responses_added = 0

        r = await session.execute(text("SELECT COUNT(*) FROM event_review_responses"))
        existing_responses = r.scalar() or 0
        if existing_responses > 0:
            print(f"  Review responses already exist ({existing_responses} found), skipping")
        else:
            for resp_data in REVIEW_RESPONSES:
                review_idx = resp_data["review_index"]
                if review_idx >= len(review_ids) or review_ids[review_idx] is None:
                    print(f"  WARNING: Review index {review_idx} not available, skipping response")
                    continue

                review_id = review_ids[review_idx]

                # Look up author user ID
                r = await session.execute(
                    text("SELECT id, first_name, last_name FROM users WHERE email = :e"),
                    {"e": resp_data["author_email"]},
                )
                author_row = r.fetchone()
                if not author_row:
                    print(f"  WARNING: User '{resp_data['author_email']}' not found, skipping response")
                    continue

                author_id = author_row[0]
                author_name = f"{author_row[1]} {author_row[2]}"

                # Look up moderator if approved
                moderated_by_id = None
                moderated_at = None
                if resp_data["moderated_by_email"]:
                    r = await session.execute(
                        text("SELECT id FROM users WHERE email = :e"),
                        {"e": resp_data["moderated_by_email"]},
                    )
                    mod_row = r.fetchone()
                    if mod_row:
                        moderated_by_id = mod_row[0]
                        moderated_at = NOW - timedelta(hours=1)

                await session.execute(
                    text("""
                        INSERT INTO event_review_responses
                            (review_id, author_id, content,
                             author_name, author_email, is_staff_response,
                             moderation_status, moderated_by_id, moderated_at,
                             created_at)
                        VALUES
                            (:review_id, :author_id, :content,
                             :author_name, :author_email, :is_staff,
                             :mod_status, :mod_by_id, :mod_at,
                             :created_at)
                    """),
                    {
                        "review_id": review_id,
                        "author_id": author_id,
                        "content": resp_data["content"],
                        "author_name": author_name,
                        "author_email": resp_data["author_email"],
                        "is_staff": resp_data["is_staff_response"],
                        "mod_status": resp_data["moderation_status"],
                        "mod_by_id": moderated_by_id,
                        "mod_at": moderated_at,
                        "created_at": NOW - timedelta(days=responses_added, hours=1),
                    },
                )
                responses_added += 1

            await session.commit()
            print(f"  Added {responses_added} staff review responses")
            print("    - APPROVED: 4")
            print("    - PENDING: 1")

        # =====================================================================
        # 4. Seed Reading Lists (public, private, shared)
        # =====================================================================
        print("\n--- Seeding Reading Lists ---")
        lists_added = 0

        r = await session.execute(text("SELECT COUNT(*) FROM reading_lists"))
        existing_lists = r.scalar() or 0
        if existing_lists > 0:
            print(f"  Reading lists already exist ({existing_lists} found), skipping")
        else:
            for list_data in READING_LISTS:
                # Look up user
                r = await session.execute(
                    text("SELECT id FROM users WHERE email = :e"),
                    {"e": list_data["patron_email"]},
                )
                user_row = r.fetchone()
                if not user_row:
                    print(f"  WARNING: User '{list_data['patron_email']}' not found, skipping list")
                    continue

                user_id = user_row[0]
                share_count = list_data.get("share_count", 0)

                await session.execute(
                    text("""
                        INSERT INTO reading_lists
                            (user_id, name, description, is_public, share_token, share_count, created_at)
                        VALUES
                            (:uid, :name, :desc, :public, :token, :share_count, :created_at)
                    """),
                    {
                        "uid": user_id,
                        "name": list_data["name"],
                        "desc": list_data["description"],
                        "public": list_data["is_public"],
                        "token": list_data["share_token"],
                        "share_count": share_count,
                        "created_at": NOW - timedelta(days=lists_added * 3),
                    },
                )

                # Get the list ID
                r = await session.execute(
                    text("SELECT id FROM reading_lists WHERE name = :n AND user_id = :uid"),
                    {"n": list_data["name"], "uid": user_id},
                )
                list_row = r.fetchone()
                if not list_row:
                    continue
                list_id = list_row[0]

                # Add items to the list
                items_added = 0
                for title in list_data["item_titles"]:
                    r = await session.execute(
                        text("SELECT id FROM catalog_items WHERE title = :t"),
                        {"t": title},
                    )
                    item_row = r.fetchone()
                    if item_row:
                        await session.execute(
                            text("""
                                INSERT INTO list_items (list_id, catalog_item_id, added_at, created_at)
                                VALUES (:lid, :cid, :added, :created)
                            """),
                            {
                                "lid": list_id,
                                "cid": item_row[0],
                                "added": NOW - timedelta(days=lists_added * 3, hours=items_added),
                                "created": NOW - timedelta(days=lists_added * 3, hours=items_added),
                            },
                        )
                        items_added += 1

                list_type = "shared" if share_count > 0 else ("public" if list_data["is_public"] else "private")
                print(f"  Created '{list_data['name']}' ({list_type}, {items_added} items)")
                lists_added += 1

            await session.commit()
            print(f"  Added {lists_added} reading lists total")
            print("    - Public: 2")
            print("    - Private: 2")
            print("    - Shared (public with active sharing): 2")

        # =====================================================================
        # Summary
        # =====================================================================
        print("\n" + "=" * 70)
        print("  UGC Seed Data Complete!")
        print("=" * 70)

        # Verify counts
        counts = {}
        for table in ["event_reviews", "content_flags", "event_review_responses", "reading_lists", "list_items"]:
            r = await session.execute(text(f"SELECT COUNT(*) FROM {table}"))
            counts[table] = r.scalar() or 0

        print(f"""
Summary:
  Event Reviews:      {counts['event_reviews']}
  Content Flags:      {counts['content_flags']}
  Review Responses:   {counts['event_review_responses']}
  Reading Lists:      {counts['reading_lists']}
  List Items:         {counts['list_items']}

Moderation Queue:
  Pending reviews:    check event_reviews WHERE moderation_status = 'PENDING'
  Pending flags:      check content_flags WHERE status = 'PENDING'
  Pending responses:  check event_review_responses WHERE moderation_status = 'PENDING'

Review Rating Distribution:
  5-star: 3 reviews   4-star: 3 reviews   3-star: 2 reviews
  2-star: 2 reviews   1-star: 2 reviews (rejected/flagged)

Content Flag Distribution:
  PENDING: 3 (SPAM, EXCESSIVE_CAPS, HATE_SPEECH)
  RESOLVED: 2 (OFF_TOPIC, SUSPICIOUS_PATTERN)
  FALSE_POSITIVE (dismissed): 2 (DUPLICATE, SUSPICIOUS_PATTERN)

Reading List Distribution:
  Public: 2    Private: 2    Shared: 2
""")


if __name__ == "__main__":
    try:
        asyncio.run(seed_ugc_data())
    except KeyboardInterrupt:
        print("\nInterrupted by user")
        sys.exit(130)
    except Exception as e:
        print(f"\nError: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
