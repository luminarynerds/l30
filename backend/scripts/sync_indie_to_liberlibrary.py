"""
One-time sync: push all approved indie ebooks from L30 to LiberLibrary.

Usage:
    docker-compose exec backend python3 scripts/sync_indie_to_liberlibrary.py

This script publishes metadata for all approved indie ebooks that haven't
been synced to LiberLibrary yet. Files are skipped if not on disk (seed data).
"""
import asyncio
import logging
import sys
import os

# Add parent to path so we can import app modules
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger(__name__)


async def main():
    from app.core.database import async_session_maker
    from app.core.config import get_settings
    from app.services.liberlibrary_client import get_liberlibrary_client
    from sqlalchemy import select, text
    from sqlalchemy.orm import selectinload
    from app.models.indie_author import IndieEbook, IndieAuthor, EbookSubmissionStatus

    settings = get_settings()

    if not settings.liberlibrary_enabled:
        logger.error("LiberLibrary is not enabled. Set LIBERLIBRARY_ENABLED=true in .env")
        return

    if settings.liberlibrary_mock:
        logger.error("LiberLibrary is in mock mode. Set LIBERLIBRARY_MOCK=false in .env")
        return

    client = get_liberlibrary_client()

    async with async_session_maker() as db:
        # Get all approved, lending-enabled indie ebooks with authors
        result = await db.execute(
            select(IndieEbook)
            .options(selectinload(IndieEbook.author))
            .where(
                IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
                IndieEbook.lending_enabled == True,
                IndieEbook.liberlibrary_ebook_id.is_(None),
            )
            .order_by(IndieEbook.id)
        )
        ebooks = result.scalars().all()
        logger.info("Found %d approved indie ebooks to sync", len(ebooks))

        if not ebooks:
            logger.info("Nothing to sync")
            return

        # Track authors we've already registered
        author_tokens: dict[int, str] = {}
        success = 0
        failed = 0

        for ebook in ebooks:
            author = ebook.author
            if not author:
                logger.warning("Ebook #%d has no author, skipping", ebook.id)
                failed += 1
                continue

            try:
                # Step 1: Get or register author
                if author.id not in author_tokens:
                    liberlibrary_email = f"indie-{author.id}@{settings.liberlibrary_library_id}.l30.local"
                    author_data = await client.register_or_get_author(
                        pen_name=author.pen_name,
                        email=liberlibrary_email,
                        bio=author.bio,
                    )
                    token = author_data.get("token") or author_data.get("access_token")
                    if not token:
                        logger.error("No token for author %d (%s), skipping their books", author.id, author.pen_name)
                        failed += 1
                        continue
                    author_tokens[author.id] = token
                    logger.info("Registered/found author %d (%s) in LiberLibrary", author.id, author.pen_name)

                token = author_tokens[author.id]

                # Step 2: Submit metadata
                liberlibrary_ebook = await client.publish_ebook(
                    author_token=token,
                    title=ebook.title,
                    description=ebook.description or "",
                    genre=ebook.genre,
                    language=ebook.language or "en",
                    isbn=ebook.isbn,
                    publication_year=ebook.publication_year,
                    cover_url=ebook.cover_url,
                    content_warnings=ebook.content_warnings or [],
                    purchase_url=ebook.purchase_url,
                )
                liberlibrary_id = liberlibrary_ebook.get("id")

                # Step 3: Upload file if it exists
                if ebook.file_path and os.path.exists(ebook.file_path):
                    with open(ebook.file_path, "rb") as f:
                        file_content = f.read()
                    filename = ebook.original_filename or f"{ebook.id}.{ebook.file_format or 'epub'}"
                    await client.upload_ebook_file(
                        author_token=token,
                        liberlibrary_ebook_id=liberlibrary_id,
                        file_content=file_content,
                        filename=filename,
                    )
                    logger.info("  Uploaded file for ebook #%d", ebook.id)
                else:
                    logger.info("  No file on disk for ebook #%d (metadata only)", ebook.id)

                # Step 4: Submit for review
                await client.submit_for_review(
                    author_token=token,
                    liberlibrary_ebook_id=liberlibrary_id,
                )

                # Store LiberLibrary ID back on L30's record
                if liberlibrary_id:
                    ebook.liberlibrary_ebook_id = liberlibrary_id
                    await db.commit()

                success += 1
                logger.info("  Published ebook #%d '%s' → LiberLibrary #%s", ebook.id, ebook.title, liberlibrary_id)

            except Exception:
                logger.exception("  Failed to publish ebook #%d '%s'", ebook.id, ebook.title)
                failed += 1

        logger.info("Sync complete: %d published, %d failed out of %d total", success, failed, len(ebooks))


if __name__ == "__main__":
    asyncio.run(main())
