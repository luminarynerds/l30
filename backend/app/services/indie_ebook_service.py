"""
Indie Ebook Services

Services for handling ebook uploads, AI content review, and file management.
"""
import hashlib
import logging
import os
import re
import secrets
from datetime import datetime, timezone, timedelta
from pathlib import Path
from typing import Optional, BinaryIO

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.indie_author import (
    IndieAuthor, IndieEbook, EbookSubmissionReview, IndieEbookBorrow,
    IndieEbookWaitlist, PublicDomainHash,
    AuthorVerificationStatus, EbookSubmissionStatus, EbookFormat,
    ReviewDecision, ReviewType, BorrowStatus
)
from ..schemas.indie_author import AIReviewResult
from .ollama_service import get_ollama_service, OllamaError

logger = logging.getLogger(__name__)

# Configuration
UPLOAD_DIR = os.getenv("INDIE_EBOOK_UPLOAD_DIR", "/app/uploads/indie_ebooks")
MAX_FILE_SIZE = 100 * 1024 * 1024  # 100MB
ALLOWED_EXTENSIONS = {".pdf", ".epub", ".mobi", ".azw3"}
ALLOWED_MIME_TYPES = {
    "application/pdf": EbookFormat.PDF,
    "application/epub+zip": EbookFormat.EPUB,
    "application/x-mobipocket-ebook": EbookFormat.MOBI,
    "application/vnd.amazon.ebook": EbookFormat.AZW3,
    "application/octet-stream": None,  # Will determine by extension
}


class EbookFileService:
    """Service for handling ebook file uploads and validation."""

    def __init__(self, upload_dir: str = UPLOAD_DIR):
        self.upload_dir = Path(upload_dir)
        self.upload_dir.mkdir(parents=True, exist_ok=True)

    def validate_file(
        self,
        filename: str,
        file_size: int,
        content_type: str
    ) -> tuple[bool, str, Optional[EbookFormat]]:
        """
        Validate uploaded file before processing.

        Returns: (is_valid, error_message, detected_format)
        """
        # Check extension
        ext = Path(filename).suffix.lower()
        if ext not in ALLOWED_EXTENSIONS:
            return False, f"Invalid file type. Allowed: {', '.join(ALLOWED_EXTENSIONS)}", None

        # Check size
        if file_size > MAX_FILE_SIZE:
            max_mb = MAX_FILE_SIZE // (1024 * 1024)
            return False, f"File too large. Maximum size: {max_mb}MB", None

        # Determine format
        file_format = ALLOWED_MIME_TYPES.get(content_type)
        if file_format is None:
            # Fallback to extension-based detection
            format_map = {
                ".pdf": EbookFormat.PDF,
                ".epub": EbookFormat.EPUB,
                ".mobi": EbookFormat.MOBI,
                ".azw3": EbookFormat.AZW3,
            }
            file_format = format_map.get(ext, EbookFormat.OTHER)

        return True, "", file_format

    async def save_file(
        self,
        file: BinaryIO,
        author_id: int,
        ebook_id: int,
        original_filename: str
    ) -> tuple[str, str, int]:
        """
        Save uploaded file to storage.

        Returns: (file_path, file_hash, file_size)
        """
        # Create author directory
        author_dir = self.upload_dir / str(author_id)
        author_dir.mkdir(parents=True, exist_ok=True)

        # Generate unique filename
        ext = Path(original_filename).suffix.lower()
        unique_name = f"{ebook_id}_{secrets.token_hex(8)}{ext}"
        file_path = author_dir / unique_name

        # Read file and compute hash
        hasher = hashlib.sha256()
        content = file.read()
        hasher.update(content)
        file_hash = hasher.hexdigest()
        file_size = len(content)

        # Write file
        with open(file_path, "wb") as f:
            f.write(content)

        return str(file_path), file_hash, file_size

    async def delete_file(self, file_path: str) -> bool:
        """Delete a file from storage."""
        try:
            path = Path(file_path)
            if path.exists():
                path.unlink()
                return True
        except Exception as e:
            logger.error(f"Failed to delete file {file_path}: {e}")
        return False

    def get_file_path(self, file_path: str) -> Optional[Path]:
        """Get file path if it exists."""
        path = Path(file_path)
        return path if path.exists() else None

    async def extract_text_sample(
        self,
        file_path: str,
        file_format: EbookFormat,
        max_chars: int = 10000
    ) -> str:
        """
        Extract text sample from ebook for AI analysis.
        Extracts from beginning and samples from middle.
        """
        try:
            if file_format == EbookFormat.PDF:
                return await self._extract_pdf_text(file_path, max_chars)
            elif file_format == EbookFormat.EPUB:
                return await self._extract_epub_text(file_path, max_chars)
            else:
                # For other formats, we can't easily extract text
                return ""
        except Exception as e:
            logger.error(f"Failed to extract text from {file_path}: {e}")
            return ""

    async def _extract_pdf_text(self, file_path: str, max_chars: int) -> str:
        """Extract text from PDF file."""
        try:
            import pypdf
            text_parts = []
            with open(file_path, "rb") as f:
                reader = pypdf.PdfReader(f)
                total_pages = len(reader.pages)

                # Get first few pages
                for i in range(min(5, total_pages)):
                    page_text = reader.pages[i].extract_text() or ""
                    text_parts.append(page_text)

                # Sample from middle
                if total_pages > 10:
                    mid_page = total_pages // 2
                    page_text = reader.pages[mid_page].extract_text() or ""
                    text_parts.append(f"\n[...middle of book...]\n{page_text}")

            full_text = "\n".join(text_parts)
            return full_text[:max_chars]
        except ImportError:
            logger.warning("pypdf not installed, skipping PDF text extraction")
            return ""
        except Exception as e:
            logger.error(f"PDF extraction error: {e}")
            return ""

    async def _extract_epub_text(self, file_path: str, max_chars: int) -> str:
        """Extract text from EPUB file."""
        try:
            import ebooklib
            from ebooklib import epub
            from bs4 import BeautifulSoup

            book = epub.read_epub(file_path)
            text_parts = []

            for item in book.get_items():
                if item.get_type() == ebooklib.ITEM_DOCUMENT:
                    soup = BeautifulSoup(item.get_content(), "html.parser")
                    text = soup.get_text(separator="\n", strip=True)
                    text_parts.append(text)

                    if sum(len(p) for p in text_parts) > max_chars:
                        break

            full_text = "\n".join(text_parts)
            return full_text[:max_chars]
        except ImportError:
            logger.warning("ebooklib/beautifulsoup not installed, skipping EPUB extraction")
            return ""
        except Exception as e:
            logger.error(f"EPUB extraction error: {e}")
            return ""

    async def estimate_word_count(
        self,
        file_path: str,
        file_format: EbookFormat
    ) -> tuple[Optional[int], Optional[int]]:
        """
        Estimate word count and page count.

        Returns: (word_count, page_count_estimate)
        """
        try:
            if file_format == EbookFormat.PDF:
                import pypdf
                with open(file_path, "rb") as f:
                    reader = pypdf.PdfReader(f)
                    page_count = len(reader.pages)

                    # Sample a few pages to estimate words per page
                    sample_pages = min(10, page_count)
                    total_words = 0
                    for i in range(sample_pages):
                        text = reader.pages[i].extract_text() or ""
                        total_words += len(text.split())

                    avg_words_per_page = total_words / sample_pages if sample_pages > 0 else 250
                    estimated_words = int(avg_words_per_page * page_count)

                    return estimated_words, page_count

            elif file_format == EbookFormat.EPUB:
                text = await self._extract_epub_text(file_path, max_chars=1000000)
                word_count = len(text.split())
                # Estimate pages at ~250 words per page
                page_count = word_count // 250
                return word_count, page_count

            return None, None
        except Exception as e:
            logger.error(f"Word count estimation error: {e}")
            return None, None


class AIContentReviewService:
    """
    AI-powered content review service for ebook submissions.
    Checks for quality, plagiarism indicators, and content appropriateness.
    """

    def __init__(self):
        self.ollama = get_ollama_service()

    async def review_ebook(
        self,
        text_sample: str,
        title: str,
        description: str,
        claimed_author: str,
        db: AsyncSession
    ) -> AIReviewResult:
        """
        Perform AI review of ebook content.
        """
        # Check for public domain match first
        public_domain_match, pd_title = await self._check_public_domain(
            text_sample, title, db
        )

        if public_domain_match:
            return AIReviewResult(
                quality_score=0,
                plagiarism_detected=True,
                plagiarism_score=100,
                public_domain_match=True,
                public_domain_title=pd_title,
                content_appropriate=True,
                content_issues=[],
                ai_generated_likelihood=0,
                recommendation=ReviewDecision.REJECT,
                detailed_analysis={
                    "rejection_reason": f"Content matches known public domain work: {pd_title}"
                }
            )

        # Run AI analysis
        try:
            analysis = await self._analyze_content(
                text_sample, title, description, claimed_author
            )
            return analysis
        except OllamaError as e:
            logger.error(f"AI review failed: {e}")
            # Return a neutral result that requires manual review
            return AIReviewResult(
                quality_score=50,
                plagiarism_detected=False,
                plagiarism_score=0,
                public_domain_match=False,
                public_domain_title=None,
                content_appropriate=True,
                content_issues=["AI review unavailable - manual review required"],
                ai_generated_likelihood=0,
                recommendation=ReviewDecision.ESCALATE,
                detailed_analysis={"error": str(e)}
            )

    async def _check_public_domain(
        self,
        text_sample: str,
        title: str,
        db: AsyncSession
    ) -> tuple[bool, Optional[str]]:
        """
        Check if content matches known public domain works.
        Uses simple heuristics and database of known works.
        """
        # Common public domain opening lines/titles
        public_domain_indicators = [
            ("call me ishmael", "Moby Dick"),
            ("it was the best of times", "A Tale of Two Cities"),
            ("it is a truth universally acknowledged", "Pride and Prejudice"),
            ("all happy families are alike", "Anna Karenina"),
            ("mr. and mrs. dursley", "Harry Potter"),  # Not public domain but commonly pirated
            ("in a hole in the ground there lived a hobbit", "The Hobbit"),
        ]

        text_lower = text_sample.lower()[:1000]
        title_lower = title.lower()

        for indicator, work_title in public_domain_indicators:
            if indicator in text_lower:
                return True, work_title

        # Check database for hash matches
        # (In production, you'd compute similarity hashes)

        return False, None

    async def _analyze_content(
        self,
        text_sample: str,
        title: str,
        description: str,
        claimed_author: str
    ) -> AIReviewResult:
        """
        Use AI to analyze content quality and appropriateness.
        """
        system_prompt = """You are a content review assistant for a library's indie ebook program.
Your job is to analyze submitted ebooks for quality and appropriateness.

Analyze the provided text sample and metadata, then provide a JSON response with:
1. quality_score (0-100): Overall writing quality
2. plagiarism_indicators (list): Any signs of copied/unoriginal content
3. content_issues (list): Any inappropriate content or concerns
4. ai_generated_likelihood (0-100): Likelihood this was AI-generated spam
5. coherence_score (0-100): How coherent and well-structured the writing is
6. recommendation: "approve", "reject", or "needs_revision"
7. summary: Brief analysis summary

Be thorough but fair. Indie authors may have imperfect writing but genuine creative work should be accepted."""

        prompt = f"""Analyze this ebook submission:

TITLE: {title}
AUTHOR: {claimed_author}
DESCRIPTION: {description}

TEXT SAMPLE:
{text_sample[:5000]}

Provide your analysis as JSON."""

        try:
            result = await self.ollama.generate(
                prompt=prompt,
                system_prompt=system_prompt,
                temperature=0.3,
                max_tokens=1000
            )

            # Parse AI response
            response_text = result.get("response", "{}")
            analysis = self._parse_ai_response(response_text)

            return AIReviewResult(
                quality_score=analysis.get("quality_score", 50),
                plagiarism_detected=len(analysis.get("plagiarism_indicators", [])) > 0,
                plagiarism_score=min(len(analysis.get("plagiarism_indicators", [])) * 20, 100),
                public_domain_match=False,
                public_domain_title=None,
                content_appropriate=len(analysis.get("content_issues", [])) == 0,
                content_issues=analysis.get("content_issues", []),
                ai_generated_likelihood=analysis.get("ai_generated_likelihood", 0),
                recommendation=self._map_recommendation(analysis.get("recommendation", "needs_revision")),
                detailed_analysis=analysis
            )

        except Exception as e:
            logger.error(f"AI analysis failed: {e}")
            raise OllamaError(f"Content analysis failed: {e}")

    def _parse_ai_response(self, response: str) -> dict:
        """Parse AI response, handling various formats."""
        import json

        # Try to extract JSON from response
        try:
            # Look for JSON block
            json_match = re.search(r'\{[\s\S]*\}', response)
            if json_match:
                return json.loads(json_match.group())
        except json.JSONDecodeError:
            pass

        # Return default structure if parsing fails
        return {
            "quality_score": 50,
            "plagiarism_indicators": [],
            "content_issues": [],
            "ai_generated_likelihood": 0,
            "coherence_score": 50,
            "recommendation": "needs_revision",
            "summary": "Unable to parse AI response - manual review required"
        }

    def _map_recommendation(self, rec: str) -> ReviewDecision:
        """Map AI recommendation string to ReviewDecision enum."""
        rec_lower = rec.lower()
        if "approve" in rec_lower:
            return ReviewDecision.APPROVE
        elif "reject" in rec_lower:
            return ReviewDecision.REJECT
        else:
            return ReviewDecision.NEEDS_REVISION


class IndieLendingService:
    """Service for managing indie ebook lending operations."""

    async def borrow_ebook(
        self,
        ebook: IndieEbook,
        user_id: int,
        db: AsyncSession
    ) -> IndieEbookBorrow:
        """
        Borrow an ebook if available.
        """
        if not ebook.is_available:
            raise ValueError("This ebook is not available for borrowing")

        # Check if user already has this book borrowed
        existing = await db.execute(
            select(IndieEbookBorrow).where(
                IndieEbookBorrow.ebook_id == ebook.id,
                IndieEbookBorrow.user_id == user_id,
                IndieEbookBorrow.status == BorrowStatus.ACTIVE
            )
        )
        if existing.scalar_one_or_none():
            raise ValueError("You have already borrowed this ebook")

        # Create borrow record
        borrow = IndieEbookBorrow(
            ebook_id=ebook.id,
            user_id=user_id,
            due_at=datetime.now(timezone.utc) + timedelta(days=ebook.borrow_duration_days),
            access_token=secrets.token_urlsafe(32),
            status=BorrowStatus.ACTIVE
        )

        # Update ebook stats
        ebook.current_borrows += 1
        ebook.total_borrows += 1

        # Update author stats
        author = await db.get(IndieAuthor, ebook.author_id)
        if author:
            author.total_borrows += 1

        db.add(borrow)
        await db.commit()
        await db.refresh(borrow)

        return borrow

    async def return_ebook(
        self,
        borrow: IndieEbookBorrow,
        rating: Optional[int],
        db: AsyncSession
    ) -> IndieEbookBorrow:
        """
        Return a borrowed ebook.
        """
        if borrow.status != BorrowStatus.ACTIVE:
            raise ValueError("This borrow is not active")

        borrow.status = BorrowStatus.RETURNED
        borrow.returned_at = datetime.now(timezone.utc)
        borrow.rating = rating

        # Update ebook stats
        ebook = await db.get(IndieEbook, borrow.ebook_id)
        if ebook:
            ebook.current_borrows = max(0, ebook.current_borrows - 1)

            # Update rating
            if rating:
                total_rating = (ebook.average_rating or 0) * ebook.rating_count + rating
                ebook.rating_count += 1
                ebook.average_rating = total_rating / ebook.rating_count

        await db.commit()
        await db.refresh(borrow)

        # Check waitlist
        await self._process_waitlist(ebook.id, db)

        return borrow

    async def _process_waitlist(self, ebook_id: int, db: AsyncSession):
        """Process waitlist when a copy becomes available."""
        # Get next person in waitlist
        result = await db.execute(
            select(IndieEbookWaitlist).where(
                IndieEbookWaitlist.ebook_id == ebook_id,
                IndieEbookWaitlist.notified_at.is_(None)
            ).order_by(IndieEbookWaitlist.position).limit(1)
        )
        waitlist_entry = result.scalar_one_or_none()

        if waitlist_entry:
            # Mark as notified (in production, send email)
            waitlist_entry.notified_at = datetime.now(timezone.utc)
            waitlist_entry.notification_expires_at = datetime.now(timezone.utc) + timedelta(hours=48)
            await db.commit()
            logger.info(f"Notified user {waitlist_entry.user_id} about available ebook {ebook_id}")

    async def join_waitlist(
        self,
        ebook_id: int,
        user_id: int,
        db: AsyncSession
    ) -> IndieEbookWaitlist:
        """Add user to waitlist for an ebook."""
        # Get current max position
        result = await db.execute(
            select(func.max(IndieEbookWaitlist.position)).where(
                IndieEbookWaitlist.ebook_id == ebook_id
            )
        )
        max_pos = result.scalar() or 0

        entry = IndieEbookWaitlist(
            ebook_id=ebook_id,
            user_id=user_id,
            position=max_pos + 1
        )

        db.add(entry)
        await db.commit()
        await db.refresh(entry)

        return entry

    async def expire_overdue_borrows(self, db: AsyncSession) -> int:
        """
        Mark overdue borrows as expired.
        Should be run periodically (e.g., daily cron).
        """
        result = await db.execute(
            select(IndieEbookBorrow).where(
                IndieEbookBorrow.status == BorrowStatus.ACTIVE,
                IndieEbookBorrow.due_at < datetime.now(timezone.utc)
            )
        )
        overdue = result.scalars().all()

        count = 0
        for borrow in overdue:
            borrow.status = BorrowStatus.EXPIRED

            # Update ebook current borrows
            ebook = await db.get(IndieEbook, borrow.ebook_id)
            if ebook:
                ebook.current_borrows = max(0, ebook.current_borrows - 1)

            count += 1

        if count > 0:
            await db.commit()
            logger.info(f"Expired {count} overdue indie ebook borrows")

        return count


# Singleton instances
_file_service: Optional[EbookFileService] = None
_ai_review_service: Optional[AIContentReviewService] = None
_lending_service: Optional[IndieLendingService] = None


def get_file_service() -> EbookFileService:
    global _file_service
    if _file_service is None:
        _file_service = EbookFileService()
    return _file_service


def get_ai_review_service() -> AIContentReviewService:
    global _ai_review_service
    if _ai_review_service is None:
        _ai_review_service = AIContentReviewService()
    return _ai_review_service


def get_lending_service() -> IndieLendingService:
    global _lending_service
    if _lending_service is None:
        _lending_service = IndieLendingService()
    return _lending_service
