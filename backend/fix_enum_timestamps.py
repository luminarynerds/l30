#!/usr/bin/env python3
"""Fix Enum classes that incorrectly have TimestampMixin."""

import re
from pathlib import Path

# Find all model files with the pattern
model_dir = Path("app/models")
files_to_fix = [
    "ai_agents.py", "announcements.py", "annual_report.py", "audit_log.py", 
    "bibframe.py", "board_audit_log.py", "book_challenge.py", "book_club.py",
    "book_drop.py", "cannabis_strain.py", "card_application.py", "catalog.py",
    "cataloging.py", "cipa_compliance.py", "circulation.py", "cohort.py",
    "collection_alert.py", "comic_cataloging.py", "compliance_tracking.py",
    "content_flag.py", "database_subscription.py", "edi.py", "embeddings.py",
    "emergency_alert.py", "emergency_operations.py", "emergency_routing.py",
    "end_of_day.py", "end_of_shift.py", "equipment.py", "event_registration.py",
    "event_review.py", "fair_scheduling.py", "fine.py", "focus_time.py",
    "found_items.py", "gamification.py", "genealogy.py", "genealogy_research.py",
    "gutenberg.py", "home_delivery.py", "indie_author.py", "inventory.py",
    "job_failure.py", "joy_capture.py", "knowledge_base.py",
    "law_enforcement_request.py", "learning.py", "learning_path.py", "legal.py",
    "lifecycle.py", "link_health.py", "lost_damaged.py", "makerspace.py",
    "marketing.py", "monitoring.py", "multi_branch.py", "notification.py",
    "onboarding.py", "outreach.py", "overdrive.py", "panic_alert.py",
    "partner_collaboration.py", "patron_activity.py", "patron_boundaries.py",
    "patron_communication.py", "patron_segmentation.py", "perfectionism_antidotes.py",
    "print.py", "print_notice.py", "professional_judgment.py", "pto.py",
    "public_records_request.py", "publisher_data.py", "reading.py",
    "release_tracker.py", "review_response.py", "rfid.py", "room.py",
    "security_integration.py", "series_management.py", "shift_swap.py",
    "signage.py", "signage_advanced.py", "sip2.py", "sms.py", "social_sharing.py",
    "staff_safety.py", "staff_schedule_fairness.py", "state_compliance.py",
    "storytime.py", "strategic.py", "streaming.py", "support_ticket.py",
    "system_status.py", "task_batching.py", "tech_booking.py", "teen_volunteer.py",
    "threat_response.py", "unified_compliance_audit.py", "usage_statistics.py",
    "user.py", "version_history.py", "volunteer.py", "weeding.py",
    "work_relationships.py"
]

count = 0
for file in files_to_fix:
    path = model_dir / file
    if not path.exists():
        continue
    
    with open(path, 'r') as f:
        content = f.read()
    
    # Replace enum.Enum, TimestampMixin with just enum.Enum
    if "enum.Enum, TimestampMixin" in content:
        new_content = content.replace("enum.Enum, TimestampMixin", "enum.Enum")
        with open(path, 'w') as f:
            f.write(new_content)
        print(f"Fixed: {file}")
        count += 1
    
    # Also handle Enum, TimestampMixin pattern
    if "Enum, TimestampMixin" in content and "enum.Enum, TimestampMixin" not in content:
        new_content = content.replace("Enum, TimestampMixin", "Enum")
        with open(path, 'w') as f:
            f.write(new_content)
        print(f"Fixed (Enum): {file}")
        count += 1

print(f"\nTotal files fixed: {count}")
