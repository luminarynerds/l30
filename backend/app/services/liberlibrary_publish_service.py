"""Service to publish approved indie ebooks from L30 to MetisLib."""
import logging
import os

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from ..models.indie_author import IndieAuthor, IndieEbook, EbookSubmissionStatus
from .metislib_client import get_metislib_client
from ..core.config import get_settings

logger = logging.getLogger(__name__)


async def publish_to_metislib(ebook_id: int, db: AsyncSession) -> bool:
    """
    Publish an approved indie ebook to MetisLib.

    Returns True on success, False on failure (non-fatal — L30 approval still stands).
    """
    settings = get_settings()
    if not settings.metislib_enabled or settings.metislib_mock:
        logger.info("MetisLib not enabled, skipping publish for ebook %d", ebook_id)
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

    client = get_metislib_client()
    author = ebook.author

    try:
        # Step 1: Register or get author in MetisLib
        metislib_email = f"indie-{author.id}@{settings.metislib_library_id}.l30.local"
        author_data = await client.register_or_get_author(
            pen_name=author.pen_name,
            email=metislib_email,
            bio=author.bio,
        )
        author_token = author_data.get("token") or author_data.get("access_token")
        if not author_token:
            logger.error("No token returned from MetisLib author registration for ebook %d", ebook_id)
            return False

        # Step 2: Submit ebook metadata
        metislib_ebook = await client.publish_ebook(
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
        metislib_ebook_id = metislib_ebook.get("id")
        if not metislib_ebook_id:
            logger.error("No ebook ID returned from MetisLib for ebook %d", ebook_id)
            return False

        # Step 3: Upload the file if it exists
        if ebook.file_path and os.path.exists(ebook.file_path):
            with open(ebook.file_path, "rb") as f:
                file_content = f.read()
            filename = ebook.original_filename or f"{ebook.id}.{ebook.file_format or 'epub'}"
            await client.upload_ebook_file(
                author_token=author_token,
                metislib_ebook_id=metislib_ebook_id,
                file_content=file_content,
                filename=filename,
            )
        else:
            logger.warning("No file found for ebook %d at %s, publishing metadata only", ebook_id, ebook.file_path)

        # Step 4: Submit for review in MetisLib
        await client.submit_for_review(
            author_token=author_token,
            metislib_ebook_id=metislib_ebook_id,
        )

        logger.info(
            "Published ebook %d ('%s') to MetisLib as ebook %d",
            ebook_id, ebook.title, metislib_ebook_id,
        )
        return True

    except Exception:
        logger.exception("Failed to publish ebook %d to MetisLib", ebook_id)
        return False
