# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Seed the behavior_tags vocabulary.

Idempotent for additions and edits: re-running upserts by slug (label,
category, sort_order are refreshed). Deactivation and removal are NOT
handled here — to retire a slug, flip active=False directly in the DB or
add a separate retirement script.
"""
import asyncio
from sqlalchemy import select
from app.core.database import async_session_maker
from app.models.acquisition_rationale import BehaviorTag

# Each row: (slug, label, category, sort_order)
SEED = [
    # life_stage
    ('new_parent', 'New parent', 'life_stage', 10),
    ('caregiving_elder', 'Caregiving an aging parent', 'life_stage', 20),
    ('post_diagnosis', 'Post-diagnosis adjustment', 'life_stage', 30),
    ('divorce_separation', 'Divorce or separation', 'life_stage', 40),
    ('job_loss_transition', 'Job loss or career change', 'life_stage', 50),
    ('retirement', 'Approaching or in retirement', 'life_stage', 60),
    ('grief_loss', 'Grief and loss', 'life_stage', 70),
    ('identity_exploration', 'Identity exploration', 'life_stage', 80),
    ('recovery_addiction', 'Recovery from addiction', 'life_stage', 90),
    ('leaving_relationship', 'Leaving an unsafe relationship', 'life_stage', 100),
    # use_moment
    ('learn_new_skill', 'Learning a new skill', 'use_moment', 10),
    ('fix_or_make_something', 'Fixing or making something', 'use_moment', 20),
    ('reference_lookup', 'Quick reference lookup', 'use_moment', 30),
    ('deep_read_sustained', 'Sustained deep reading', 'use_moment', 40),
    ('short_burst_reading', 'Short-burst / fragmented attention reading', 'use_moment', 50),
    ('read_aloud_with_child', 'Reading aloud with a child', 'use_moment', 60),
    ('sit_with_difficult_emotion', 'Sitting with a difficult emotion', 'use_moment', 70),
    # serendipity
    ('shelf_anchor_essay', 'Shelf-anchor essay collection', 'serendipity', 10),
    ('microhistory_curiosity', 'Microhistory / curiosity reading', 'serendipity', 20),
    ('local_cultural_commentary', 'Local cultural commentary', 'serendipity', 30),
    # protected
    ('private_need_health', 'Private health need', 'protected', 10),
    ('private_need_money', 'Private financial need', 'protected', 20),
    ('private_need_legal', 'Private legal need', 'protected', 30),
    ('local_history_record', 'Local history record', 'protected', 40),
    # community
    ('bridge_topics_overlap', 'Bridges topics patrons mentally overlap', 'community', 10),
    ('library_of_things_companion', 'Companion to Library of Things item', 'community', 20),
]


async def main():
    async with async_session_maker() as session:
        for slug, label, category, sort_order in SEED:
            existing = await session.execute(
                select(BehaviorTag).where(BehaviorTag.slug == slug)
            )
            tag = existing.scalar_one_or_none()
            if tag is None:
                session.add(BehaviorTag(slug=slug, label=label, category=category, sort_order=sort_order))
            else:
                tag.label = label
                tag.category = category
                tag.sort_order = sort_order
        await session.commit()
        result = await session.execute(select(BehaviorTag))
        print(f"Behavior tags in DB: {len(result.scalars().all())}")


if __name__ == '__main__':
    asyncio.run(main())
