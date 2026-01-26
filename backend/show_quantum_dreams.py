"""Show Quantum Dreams reviews"""
import asyncio
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker
from app.core.config import get_settings
from app.models.indie_author import IndieEbook, IndieEbookReview
from app.models.user import User

settings = get_settings()
engine = create_async_engine(settings.database_url, echo=False)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

async def query():
    async with async_session() as session:
        result = await session.execute(
            select(IndieEbook).where(IndieEbook.title == 'Quantum Dreams')
        )
        ebook = result.scalar_one_or_none()

        if ebook:
            print(f'\n{"="*80}')
            print(f'EBOOK: {ebook.title}')
            print(f'Genre: {ebook.genre}')
            print(f'Average Rating: {ebook.average_rating} stars')
            print(f'Total Reviews: {ebook.rating_count}')
            print(f'{"-"*80}')

            result = await session.execute(
                select(IndieEbookReview)
                .where(IndieEbookReview.ebook_id == ebook.id)
                .order_by(IndieEbookReview.rating.desc())
            )
            reviews = result.scalars().all()

            print(f'\nREVIEWS:\n')
            for i, review in enumerate(reviews, 1):
                result = await session.execute(
                    select(User).where(User.id == review.user_id)
                )
                reviewer = result.scalar_one_or_none()

                print(f'{i}. {"⭐" * review.rating} ({review.rating}/5)')
                if reviewer:
                    print(f'   By: {reviewer.first_name} {reviewer.last_name}')
                print(f'   Date: {review.created_at.strftime("%Y-%m-%d")}')
                if review.review_text:
                    if len(review.review_text) > 150:
                        print(f'   Review: {review.review_text[:150]}...')
                    else:
                        print(f'   Review: {review.review_text}')
                print(f'   Helpful: {review.helpful_count}')
                print()

            print('='*80)

    await engine.dispose()

asyncio.run(query())
