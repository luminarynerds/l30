# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Collectible Card Service
Issues physical keepsake cards for digital purchases.
"""
import secrets
from datetime import datetime, timezone

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.collectible_card import CollectibleCard, CardEdition


def generate_serial_number() -> str:
    now = datetime.now(timezone.utc)
    date_part = now.strftime("%Y%m%d")
    random_part = secrets.token_hex(2).upper()
    return f"CC-{date_part}-{random_part}"


async def issue_card(
    db: AsyncSession,
    ebook,
    owner_id: int,
    order_id: int = None,
    edition: CardEdition = CardEdition.STANDARD,
) -> CollectibleCard:
    card = CollectibleCard(
        ebook_id=ebook.id,
        owner_id=owner_id,
        order_id=order_id,
        serial_number=generate_serial_number(),
        edition=edition,
        cached_title=ebook.title,
        cached_author_name=ebook.author.pen_name if ebook.author else "Unknown",
        cached_cover_url=ebook.cover_url,
        qr_url=f"/indie/author/{ebook.author.id}" if ebook.author else None,
    )
    db.add(card)
    await db.flush()
    return card


async def get_user_cards(db: AsyncSession, user_id: int, page: int = 1, page_size: int = 20):
    offset = (page - 1) * page_size
    result = await db.execute(
        select(CollectibleCard).where(CollectibleCard.owner_id == user_id)
        .order_by(CollectibleCard.issued_at.desc()).offset(offset).limit(page_size)
    )
    cards = result.scalars().all()
    count_result = await db.execute(
        select(func.count(CollectibleCard.id)).where(CollectibleCard.owner_id == user_id)
    )
    total = count_result.scalar() or 0
    return cards, total


async def mark_as_signed(db: AsyncSession, card_id: int) -> CollectibleCard:
    result = await db.execute(select(CollectibleCard).where(CollectibleCard.id == card_id))
    card = result.scalar_one_or_none()
    if not card:
        raise ValueError("Card not found")
    card.is_signed = True
    card.signed_at = datetime.now(timezone.utc)
    card.edition = CardEdition.SIGNED
    await db.flush()
    return card


async def increment_print_count(db: AsyncSession, card_id: int) -> CollectibleCard:
    result = await db.execute(select(CollectibleCard).where(CollectibleCard.id == card_id))
    card = result.scalar_one_or_none()
    if not card:
        raise ValueError("Card not found")
    card.print_count += 1
    await db.flush()
    return card
