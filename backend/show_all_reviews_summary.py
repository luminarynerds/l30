"""Show summary of all ebooks with reviews"""
import asyncio
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker
from app.core.config import get_settings
from app.models.indie_author import IndieEbook, IndieEbookReview, EbookSubmissionStatus

settings = get_settings()
engine = create_async_engine(settings.database_url, echo=False)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

async def query():
    async with async_session() as session:
        result = await session.execute(
            select(IndieEbook)
            .where(IndieEbook.submission_status == EbookSubmissionStatus.approved)
            .order_by(IndieEbook.average_rating.desc())
        )
        ebooks = result.scalars().all()

        print('\n' + '='*100)
        print('INDIE EBOOK REVIEWS SUMMARY')
        print('='*100)
        print(f'\n{"Title":<35} {"Genre":<20} {"Avg Rating":<12} {"Reviews":<10}')
        print('-'*100)

        total_reviews = 0
        for ebook in ebooks:
            rating_display = f'{ebook.average_rating:.2f} ⭐' if ebook.average_rating else 'No rating'
            print(f'{ebook.title:<35} {(ebook.genre or "N/A"):<20} {rating_display:<12} {ebook.rating_count:<10}')
            total_reviews += ebook.rating_count

        print('-'*100)
        print(f'\nTotal: {len(ebooks)} approved ebooks with {total_reviews} total reviews')
        print('='*100 + '\n')

    await engine.dispose()

asyncio.run(query())
