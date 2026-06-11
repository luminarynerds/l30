# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
from sqlalchemy import select

from app.models.support_ticket import SupportTicket
from app.models.notification import Notification, NotificationType
from app.models.knowledge_base import FAQChatbotConversation


async def test_handoff_creates_ticket_notifies_and_records(client, db, test_admin):
    payload = {
        "message": "I need help with my account",
        "contact_method": "email",
        "patron_name": "Pat Patron",
        "conversation_context": [
            {"role": "user", "text": "hi"},
            {"role": "bot", "text": "hello"},
            {"role": "user", "text": "still stuck"},
        ],
    }
    resp = await client.post("/api/v1/faq-chatbot/handoff", json=payload)
    assert resp.status_code == 200, resp.text
    assert resp.json()["success"] is True

    ticket = (await db.execute(select(SupportTicket))).scalars().first()
    assert ticket is not None
    assert ticket.subject_line == "Help chat handoff"
    assert "I need help with my account" in ticket.issue_description
    assert "3 help-chat exchange" in ticket.issue_description

    convo = (await db.execute(select(FAQChatbotConversation))).scalars().first()
    assert convo is not None
    assert convo.escalated_to_support is True
    assert convo.support_ticket_id == ticket.id

    notes = (await db.execute(
        select(Notification).where(
            Notification.notification_type == NotificationType.STAFF_HELP_REQUESTED
        )
    )).scalars().all()
    assert len(notes) >= 1


async def test_handoff_redacts_pii_in_ticket(client, db):
    payload = {
        "message": "reach me at secret@example.com or 555-123-4567",
        "contact_method": "email",
        "conversation_context": [],
    }
    resp = await client.post("/api/v1/faq-chatbot/handoff", json=payload)
    assert resp.status_code == 200, resp.text

    ticket = (await db.execute(select(SupportTicket))).scalars().first()
    assert "secret@example.com" not in ticket.issue_description
    assert "[email]" in ticket.issue_description
    assert "[phone]" in ticket.issue_description
