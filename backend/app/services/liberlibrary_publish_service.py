"""Service to publish approved indie ebooks from L30 to LiberLibrary."""
import logging
import os

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from ..models.indie_author import IndieAuthor, IndieEbook, EbookSubmissionStatus
from .liberlibrary_client import get_liberlibrary_client
from ..core.config import get_settings

logger = logging.getLogger(__name__)


async def publish_to_liberlibrary(ebook_id: int, db: AsyncSession) -> bool:
    """
    Publish an approved indie ebook to LiberLibrary.

    Returns True on success, False on failure (non-fatal — L30 approval still stands).
    """
    settings = get_settings()
    if not settings.liberlibrary_enabled or settings.liberlibrary_mock:
        logger.info("LiberLibrary not enabled, skipping publish for ebook %d", ebook_id)
        return False

    # Fetch ebook with author
    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(IndieEbook.id == ebook_id)
    )
    ebook = result.scalar_one_or_none()
    if not ebook or not ebook.author:
        logger.error("Ebook %d or its author not found", ebook_id)
        return False

    if ebook.submission_status != EbookSubmissionStatus.APPROVED:
        logger.warning("Ebook %d is not approved (status=%s), skipping", ebook_id, ebook.submission_status)
        return False

    client = get_liberlibrary_client()
    author = ebook.author

    try:
        # Step 1: Register or get author in LiberLibrary
        liberlibrary_email = f"indie-{author.id}@{settings.liberlibrary_library_id}.l30.local"
        author_data = await client.register_or_get_author(
            pen_name=author.pen_name,
            email=liberlibrary_email,
            bio=author.bio,
        )
        author_token = author_data.get("token") or author_data.get("access_token")
        if not author_token:
            logger.error("No token returned from LiberLibrary author registration for ebook %d", ebook_id)
            return False

        # Step 2: Submit ebook metadata
        liberlibrary_ebook = await client.publish_ebook(
            author_token=author_token,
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
        liberlibrary_ebook_id = liberlibrary_ebook.get("id")
        if not liberlibrary_ebook_id:
            logger.error("No ebook ID returned from LiberLibrary for ebook %d", ebook_id)
            return False

        # Step 3: Upload the file if it exists
        if ebook.file_path and os.path.exists(ebook.file_path):
            with open(ebook.file_path, "rb") as f:
                file_content = f.read()
            filename = ebook.original_filename or f"{ebook.id}.{ebook.file_format or 'epub'}"
            await client.upload_ebook_file(
                author_token=author_token,
                liberlibrary_ebook_id=liberlibrary_ebook_id,
                file_content=file_content,
                filename=filename,
            )
        else:
            logger.warning("No file found for ebook %d at %s, publishing metadata only", ebook_id, ebook.file_path)

        # Step 4: Submit for review in LiberLibrary
        await client.submit_for_review(
            author_token=author_token,
            liberlibrary_ebook_id=liberlibrary_ebook_id,
        )

        logger.info(
            "Published ebook %d ('%s') to LiberLibrary as ebook %d",
            ebook_id, ebook.title, liberlibrary_ebook_id,
        )
        return True

    except Exception:
        logger.exception("Failed to publish ebook %d to LiberLibrary", ebook_id)
        return False
