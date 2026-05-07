# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
import asyncio
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from app.core.database import async_session_maker
from app.core.security import hash_password
from app.models.user import User
from app.models.indie_author import IndieAuthor, IndieEbook
from sqlalchemy import select

async def seed():
    async with async_session_maker() as s:
        # Check if already exists
        existing = await s.execute(select(User).where(User.email == 'margaux.vane@indie.l30.org'))
        if existing.scalar_one_or_none():
            print('User already exists, skipping')
            return

        # Create user via ORM (handles all defaults)
        user = User(
            email='margaux.vane@indie.l30.org',
            password_hash=hash_password('IndieAuthor2026!'),
            first_name='Margaux',
            last_name='Vane',
            role='PATRON',
            is_active=True,
            patron_status='ACTIVE',
            email_verified=True,
        )
        s.add(user)
        await s.flush()
        print(f'Created user: {user.id}')

        # Create indie author
        author = IndieAuthor(
            user_id=user.id,
            pen_name='Margaux Vane',
            bio='Gothic romance and dark fantasy author. Her debut novel "The Burning Classroom" spent three weeks as the most-borrowed indie title at L30 Library. When not writing, she teaches creative writing workshops at the library.',
            profile_image_url='https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&h=200&fit=crop',
            website_url='https://margauxvane.com',
            verification_status='verified',
            agreement_accepted=True,
            total_submissions=3,
            approved_books=3,
            rejected_books=0,
            total_borrows=47,
            trust_level=3,
        )
        s.add(author)
        await s.flush()
        print(f'Created indie author: {author.id}')

        books = [
            IndieEbook(
                author_id=author.id,
                title='The Burning Classroom',
                description='When substitute teacher Elara Voss discovers her new school was built on the ruins of a witch trial courthouse, she must confront the ghosts of persecution that still haunt the halls. A gothic tale of power, memory, and the fires we carry.',
                genre='Horror',
                content_rating='pg13',
                content_warnings=['supernatural themes', 'historical violence'],
                submission_status='approved',
                total_copies=5,
                borrow_duration_days=21,
                total_borrows=31,
                current_borrows=0,
                average_rating=4.3,
                rating_count=12,
                lending_enabled=True,
                publication_year=2025,
            ),
            IndieEbook(
                author_id=author.id,
                title='Velvet & Thorns',
                description='A queer dark fantasy romance set in a crumbling estate where two rival florists must collaborate on a wedding that could break a century-old curse -- or bind them to it forever.',
                genre='Romance',
                content_rating='r',
                content_warnings=['sexual content', 'dark themes'],
                submission_status='approved',
                total_copies=3,
                borrow_duration_days=21,
                total_borrows=11,
                current_borrows=0,
                average_rating=4.6,
                rating_count=7,
                lending_enabled=True,
                publication_year=2026,
            ),
            IndieEbook(
                author_id=author.id,
                title='The Cartographer of Lost Places',
                description='Historical fantasy about a mapmaker in 1890s New Orleans who discovers her maps can open doors to places that no longer exist. But some places were lost for a reason.',
                genre='Fantasy',
                content_rating='pg13',
                content_warnings=['grief', 'mild horror'],
                submission_status='approved',
                total_copies=4,
                borrow_duration_days=21,
                total_borrows=5,
                current_borrows=0,
                average_rating=0,
                rating_count=0,
                lending_enabled=True,
                publication_year=2026,
            ),
        ]
        for b in books:
            s.add(b)
            print(f'  Created ebook: {b.title}')

        await s.commit()
        print('Done!')

asyncio.run(seed())
