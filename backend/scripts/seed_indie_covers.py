import asyncio
import sys, os, shutil, random
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from app.core.database import async_session_maker
from sqlalchemy import text

STAGING = '/app/uploads/catalog-images/staging'
BASE = '/app/uploads/catalog-images'

async def seed():
    # Get available cover files
    covers = sorted(os.listdir(STAGING))
    print(f'Available covers: {len(covers)}')

    async with async_session_maker() as s:
        r = await s.execute(text('SELECT id, title FROM indie_ebooks WHERE cover_url IS NULL ORDER BY id'))
        books = r.fetchall()
        print(f'Books needing covers: {len(books)}')

        # Shuffle covers for variety
        random.seed(42)
        random.shuffle(covers)

        for i, (book_id, title) in enumerate(books):
            cover_file = covers[i % len(covers)]
            # Create directory for this book
            book_dir = os.path.join(BASE, str(book_id))
            os.makedirs(book_dir, exist_ok=True)
            # Copy cover
            src = os.path.join(STAGING, cover_file)
            dst = os.path.join(book_dir, cover_file)
            shutil.copy2(src, dst)
            # Update DB
            cover_url = f'/uploads/catalog-images/{book_id}/{cover_file}'
            await s.execute(
                text('UPDATE indie_ebooks SET cover_url = :url WHERE id = :id'),
                {'url': cover_url, 'id': book_id}
            )
            print(f'  {title} -> {cover_file}')

        await s.commit()
        print('Done!')

asyncio.run(seed())
