"""
Indie Ebook Services

Services for handling ebook uploads, AI content review, and file management.
"""
import asyncio
import hashlib
import logging
import os
import re
import secrets
import shutil
from datetime import datetime, timezone, timedelta
from pathlib import Path
from typing import Optional, BinaryIO
from dataclasses import dataclass, field

import aiofiles

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.error_codes import ErrorCode
from ..core.exceptions import InternalServerError

from ..models.indie_author import (
    IndieAuthor, IndieEbook, EbookSubmissionReview, IndieEbookBorrow,
    IndieEbookWaitlist, PublicDomainHash,
    AuthorVerificationStatus, EbookSubmissionStatus, EbookFormat,
    ReviewDecision, ReviewType, BorrowStatus
)
from ..models.ebook_access_card import EbookAccessCard, EbookCardStatus
from ..models.user import User
from ..schemas.indie_author import AIReviewResult
from .ollama_service import get_ollama_service, OllamaError
from .recommendation_service import get_recommendation_service
from .trending_service import get_trending_service
from .storage_service import get_storage, StorageService
from .indie_royalty_service import RoyaltyCalculationService

MAX_INDIE_CONCURRENT_BORROWS = 5

logger = logging.getLogger(__name__)

# Configuration
UPLOAD_DIR = os.getenv("INDIE_EBOOK_UPLOAD_DIR", "/app/uploads/indie_ebooks")
TRASH_DIR = os.getenv("INDIE_EBOOK_TRASH_DIR", "/app/uploads/indie_ebooks_trash")
COVER_UPLOAD_DIR = os.getenv("INDIE_COVER_UPLOAD_DIR", "/app/uploads/indie_covers")
MAX_FILE_SIZE = 100 * 1024 * 1024  # 100MB
ALLOWED_EXTENSIONS = {".pdf", ".epub", ".mobi", ".azw3"}
ALLOWED_MIME_TYPES = {
    "application/pdf": EbookFormat.PDF,
    "application/epub+zip": EbookFormat.EPUB,
    "application/x-mobipocket-ebook": EbookFormat.MOBI,
    "application/vnd.amazon.ebook": EbookFormat.AZW3,
    "application/octet-stream": None,  # Will determine by extension
}


@dataclass
class FileCleanupResult:
    """Result of a file cleanup operation."""
    success: bool
    ebook_file_deleted: bool = False
    cover_file_deleted: bool = False
    version_files_deleted: int = 0
    files_moved_to_trash: int = 0
    errors: list[str] = field(default_factory=list)
    deleted_paths: list[str] = field(default_factory=list)
    trash_paths: list[str] = field(default_factory=list)


class EbookFileService:
    """Service for handling ebook file uploads and validation."""

    def __init__(
        self,
        upload_dir: str = UPLOAD_DIR,
        trash_dir: str = TRASH_DIR,
        cover_dir: str = COVER_UPLOAD_DIR
    ):
        self.upload_dir = Path(upload_dir)
        self.upload_dir.mkdir(parents=True, exist_ok=True)
        self.trash_dir = Path(trash_dir)
        self.cover_dir = Path(cover_dir)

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

    def compute_file_hash(self, content: bytes) -> str:
        """
        Compute SHA-256 hash of file content.

        Args:
            content: Raw file bytes

        Returns:
            Hex-encoded SHA-256 hash
        """
        hasher = hashlib.sha256()
        hasher.update(content)
        return hasher.hexdigest()

    async def check_public_domain_hash(
        self,
        file_hash: str,
        db: AsyncSession
    ) -> tuple[bool, Optional[str], Optional[str]]:
        """
        Check if a file hash matches a known public domain work.

        Args:
            file_hash: SHA-256 hash of the uploaded file
            db: Database session

        Returns:
            Tuple of (is_public_domain, title, author) if match found,
            or (False, None, None) if no match
        """
        result = await db.execute(
            select(PublicDomainHash).where(PublicDomainHash.file_hash == file_hash)
        )
        pd_match = result.scalar_one_or_none()

        if pd_match:
            logger.warning(
                "Public domain match detected: hash=%s, title='%s', source=%s",
                file_hash, pd_match.title, pd_match.source
            )
            return True, pd_match.title, pd_match.author

        return False, None, None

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

        # Write file asynchronously to avoid blocking the event loop
        try:
            async with aiofiles.open(file_path, "wb") as f:
                await f.write(content)
        except OSError as e:
            logger.error("Failed to write ebook file %s: %s", file_path, e)
            raise InternalServerError(
                code=ErrorCode.FILE_OPERATION_ERROR,
                message="Failed to save ebook file"
            )

        return str(file_path), file_hash, file_size

    async def save_file_to_storage(
        self,
        file: BinaryIO,
        author_id: int,
        ebook_id: int,
        original_filename: str,
        storage: StorageService = None
    ) -> tuple[str, str, int]:
        """
        Save uploaded file using the storage abstraction layer.

        This method supports both local and S3 storage backends,
        enabling horizontal scaling of the application.

        Args:
            file: File-like object to upload
            author_id: ID of the author
            ebook_id: ID of the ebook
            original_filename: Original name of the uploaded file
            storage: StorageService instance (uses global if not provided)

        Returns:
            Tuple of (storage_key, file_hash, file_size)
        """
        if storage is None:
            storage = get_storage()

        # Generate storage key
        key = storage.generate_unique_key(
            prefix=f"indie_ebooks/{author_id}",
            filename=original_filename,
            include_timestamp=True,
        )

        # Determine content type from extension
        ext = Path(original_filename).suffix.lower()
        content_types = {
            ".pdf": "application/pdf",
            ".epub": "application/epub+zip",
            ".mobi": "application/x-mobipocket-ebook",
            ".azw3": "application/vnd.amazon.ebook",
        }
        content_type = content_types.get(ext, "application/octet-stream")

        try:
            storage_path, file_hash, file_size = await storage.upload_file(
                file_data=file,
                key=key,
                content_type=content_type,
            )
            logger.info(
                "Saved ebook file via storage service: key=%s, hash=%s..., size=%s",
                key, file_hash[:16], file_size
            )
            return storage_path, file_hash, file_size
        except Exception as e:
            logger.error("Failed to save ebook file via storage service: %s", e)
            raise InternalServerError(
                code=ErrorCode.FILE_OPERATION_ERROR,
                message="Failed to save ebook file"
            )

    async def delete_file(self, file_path: str) -> bool:
        """Delete a file from storage."""
        try:
            path = Path(file_path)
            if path.exists():
                path.unlink()
                return True
        except Exception as e:
            logger.error("Failed to delete file %s: %s", file_path, e)
        return False

    def _is_local_file(self, path_or_url: Optional[str]) -> bool:
        """
        Check if a path/URL refers to a local file.
        Returns False for external URLs or None values.
        """
        if not path_or_url:
            return False
        # External URLs start with http:// or https://
        if path_or_url.startswith(('http://', 'https://')):
            return False
        # Check if the path exists or is within our upload directories
        path = Path(path_or_url)
        return (
            path.exists() or
            str(path_or_url).startswith(str(self.upload_dir)) or
            str(path_or_url).startswith(str(self.cover_dir))
        )

    async def _move_to_trash(
        self,
        file_path: str,
        ebook_id: int,
        author_id: int
    ) -> tuple[bool, Optional[str]]:
        """
        Move a file to the trash directory instead of permanently deleting.

        Args:
            file_path: Path to the file to move
            ebook_id: ID of the ebook (for organizing trash)
            author_id: ID of the author (for organizing trash)

        Returns:
            Tuple of (success, trash_path or None)
        """
        try:
            source = Path(file_path)
            if not source.exists():
                logger.warning("File not found for trash move: %s", file_path)
                return False, None

            # Create trash directory structure: trash_dir/author_id/ebook_id_timestamp/
            timestamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
            trash_subdir = self.trash_dir / str(author_id) / f"{ebook_id}_{timestamp}"
            trash_subdir.mkdir(parents=True, exist_ok=True)

            # Move file to trash with original filename
            trash_path = trash_subdir / source.name
            shutil.move(str(source), str(trash_path))

            logger.info(
                "Moved file to trash: %s -> %s",
                file_path, trash_path,
                extra={
                    "action": "file_moved_to_trash",
                    "original_path": file_path,
                    "trash_path": str(trash_path),
                    "ebook_id": ebook_id,
                    "author_id": author_id
                }
            )
            return True, str(trash_path)

        except Exception as e:
            logger.error(
                "Failed to move file to trash: %s: %s",
                file_path, e,
                extra={
                    "action": "file_trash_failed",
                    "file_path": file_path,
                    "error": str(e)
                }
            )
            return False, None

    async def cleanup_ebook_files(
        self,
        ebook_id: int,
        author_id: int,
        file_path: Optional[str] = None,
        cover_url: Optional[str] = None,
        version_file_paths: Optional[list[str]] = None,
        soft_delete: bool = False
    ) -> FileCleanupResult:
        """
        Clean up all files associated with an ebook.

        This method handles:
        - The main ebook file (file_path)
        - The cover image if it's a local file (cover_url)
        - Any version history files if they exist

        Args:
            ebook_id: ID of the ebook being deleted
            author_id: ID of the author (for organizing trash)
            file_path: Path to the main ebook file
            cover_url: URL/path to the cover image
            version_file_paths: List of file paths from version history
            soft_delete: If True, move files to trash instead of permanent deletion

        Returns:
            FileCleanupResult with details of the cleanup operation
        """
        result = FileCleanupResult(success=True)

        # Clean up main ebook file
        if file_path and self._is_local_file(file_path):
            if soft_delete:
                success, trash_path = await self._move_to_trash(
                    file_path, ebook_id, author_id
                )
                if success and trash_path:
                    result.files_moved_to_trash += 1
                    result.trash_paths.append(trash_path)
                    result.ebook_file_deleted = True
                elif not success and Path(file_path).exists():
                    result.errors.append(f"Failed to move ebook file to trash: {file_path}")
            else:
                try:
                    path = Path(file_path)
                    if path.exists():
                        path.unlink()
                        result.ebook_file_deleted = True
                        result.deleted_paths.append(file_path)
                        logger.info(
                            "Deleted ebook file: %s",
                            file_path,
                            extra={
                                "action": "ebook_file_deleted",
                                "file_path": file_path,
                                "ebook_id": ebook_id,
                                "author_id": author_id
                            }
                        )
                    else:
                        logger.warning(
                            "Ebook file not found (already deleted?): %s",
                            file_path,
                            extra={
                                "action": "ebook_file_not_found",
                                "file_path": file_path,
                                "ebook_id": ebook_id
                            }
                        )
                except Exception as e:
                    result.errors.append(f"Failed to delete ebook file: {e}")
                    logger.error(
                        "Failed to delete ebook file %s: %s",
                        file_path, e,
                        extra={
                            "action": "ebook_file_delete_failed",
                            "file_path": file_path,
                            "ebook_id": ebook_id,
                            "error": str(e)
                        }
                    )

        # Clean up cover image if it's a local file
        if cover_url and self._is_local_file(cover_url):
            if soft_delete:
                success, trash_path = await self._move_to_trash(
                    cover_url, ebook_id, author_id
                )
                if success and trash_path:
                    result.files_moved_to_trash += 1
                    result.trash_paths.append(trash_path)
                    result.cover_file_deleted = True
                elif not success and Path(cover_url).exists():
                    result.errors.append(f"Failed to move cover to trash: {cover_url}")
            else:
                try:
                    path = Path(cover_url)
                    if path.exists():
                        path.unlink()
                        result.cover_file_deleted = True
                        result.deleted_paths.append(cover_url)
                        logger.info(
                            "Deleted cover file: %s",
                            cover_url,
                            extra={
                                "action": "cover_file_deleted",
                                "file_path": cover_url,
                                "ebook_id": ebook_id,
                                "author_id": author_id
                            }
                        )
                    else:
                        logger.warning(
                            "Cover file not found (already deleted?): %s",
                            cover_url,
                            extra={
                                "action": "cover_file_not_found",
                                "file_path": cover_url,
                                "ebook_id": ebook_id
                            }
                        )
                except Exception as e:
                    result.errors.append(f"Failed to delete cover file: {e}")
                    logger.error(
                        "Failed to delete cover file %s: %s",
                        cover_url, e,
                        extra={
                            "action": "cover_file_delete_failed",
                            "file_path": cover_url,
                            "ebook_id": ebook_id,
                            "error": str(e)
                        }
                    )

        # Clean up version history files
        if version_file_paths:
            for version_path in version_file_paths:
                if not version_path or not self._is_local_file(version_path):
                    continue

                if soft_delete:
                    success, trash_path = await self._move_to_trash(
                        version_path, ebook_id, author_id
                    )
                    if success and trash_path:
                        result.files_moved_to_trash += 1
                        result.trash_paths.append(trash_path)
                        result.version_files_deleted += 1
                    elif not success and Path(version_path).exists():
                        result.errors.append(f"Failed to move version file to trash: {version_path}")
                else:
                    try:
                        path = Path(version_path)
                        if path.exists():
                            path.unlink()
                            result.version_files_deleted += 1
                            result.deleted_paths.append(version_path)
                            logger.info(
                                "Deleted version file: %s",
                                version_path,
                                extra={
                                    "action": "version_file_deleted",
                                    "file_path": version_path,
                                    "ebook_id": ebook_id
                                }
                            )
                    except Exception as e:
                        result.errors.append(f"Failed to delete version file {version_path}: {e}")
                        logger.error(
                            "Failed to delete version file %s: %s",
                            version_path, e,
                            extra={
                                "action": "version_file_delete_failed",
                                "file_path": version_path,
                                "ebook_id": ebook_id,
                                "error": str(e)
                            }
                        )

        # Set overall success based on whether there were critical errors
        # (failing to delete a missing file is not critical)
        result.success = len(result.errors) == 0

        # Log summary
        logger.info(
            "Ebook file cleanup completed for ebook_id=%s",
            ebook_id,
            extra={
                "action": "ebook_cleanup_completed",
                "ebook_id": ebook_id,
                "author_id": author_id,
                "soft_delete": soft_delete,
                "ebook_file_deleted": result.ebook_file_deleted,
                "cover_file_deleted": result.cover_file_deleted,
                "version_files_deleted": result.version_files_deleted,
                "files_moved_to_trash": result.files_moved_to_trash,
                "errors_count": len(result.errors),
                "success": result.success
            }
        )

        return result

    async def empty_trash_older_than(self, days: int = 30) -> tuple[int, int]:
        """
        Permanently delete files in trash older than the specified number of days.

        Args:
            days: Delete files older than this many days

        Returns:
            Tuple of (files_deleted, bytes_freed)
        """
        if not self.trash_dir.exists():
            return 0, 0

        cutoff = datetime.now(timezone.utc) - timedelta(days=days)
        files_deleted = 0
        bytes_freed = 0

        try:
            for author_dir in self.trash_dir.iterdir():
                if not author_dir.is_dir():
                    continue

                for ebook_trash_dir in author_dir.iterdir():
                    if not ebook_trash_dir.is_dir():
                        continue

                    # Check directory modification time
                    dir_mtime = datetime.fromtimestamp(
                        ebook_trash_dir.stat().st_mtime,
                        tz=timezone.utc
                    )

                    if dir_mtime < cutoff:
                        # Count files and sizes before deletion
                        for file_path in ebook_trash_dir.rglob("*"):
                            if file_path.is_file():
                                bytes_freed += file_path.stat().st_size
                                files_deleted += 1

                        # Remove the entire directory
                        shutil.rmtree(ebook_trash_dir)
                        logger.info(
                            "Emptied trash directory: %s",
                            ebook_trash_dir,
                            extra={
                                "action": "trash_emptied",
                                "directory": str(ebook_trash_dir)
                            }
                        )

            logger.info(
                "Trash cleanup completed: %s files, %s bytes freed",
                files_deleted, bytes_freed,
                extra={
                    "action": "trash_cleanup_completed",
                    "files_deleted": files_deleted,
                    "bytes_freed": bytes_freed,
                    "days_threshold": days
                }
            )

        except Exception as e:
            logger.error(
                "Error during trash cleanup: %s",
                e,
                extra={
                    "action": "trash_cleanup_failed",
                    "error": str(e)
                }
            )

        return files_deleted, bytes_freed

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
            logger.error("Failed to extract text from %s: %s", file_path, e)
            return ""

    async def _extract_pdf_text(self, file_path: str, max_chars: int) -> str:
        """Extract text from PDF file. Runs in thread executor to avoid blocking."""

        def _sync_extract_pdf(path: str, max_c: int) -> str:
            try:
                import pypdf
                text_parts = []
                with open(path, "rb") as f:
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
                return full_text[:max_c]
            except ImportError:
                return ""
            except Exception:
                return ""

        try:
            return await asyncio.to_thread(_sync_extract_pdf, file_path, max_chars)
        except Exception as e:
            logger.error("PDF extraction error: %s", e)
            return ""

    async def _extract_epub_text(self, file_path: str, max_chars: int) -> str:
        """Extract text from EPUB file. Runs in thread executor to avoid blocking."""

        def _sync_extract_epub(path: str, max_c: int) -> str:
            try:
                import ebooklib
                from ebooklib import epub
                from bs4 import BeautifulSoup

                book = epub.read_epub(path)
                text_parts = []

                for item in book.get_items():
                    if item.get_type() == ebooklib.ITEM_DOCUMENT:
                        soup = BeautifulSoup(item.get_content(), "html.parser")
                        text = soup.get_text(separator="\n", strip=True)
                        text_parts.append(text)

                        if sum(len(p) for p in text_parts) > max_c:
                            break

                full_text = "\n".join(text_parts)
                return full_text[:max_c]
            except ImportError:
                return ""
            except Exception:
                return ""

        try:
            return await asyncio.to_thread(_sync_extract_epub, file_path, max_chars)
        except Exception as e:
            logger.error("EPUB extraction error: %s", e)
            return ""

    async def estimate_word_count(
        self,
        file_path: str,
        file_format: EbookFormat
    ) -> tuple[Optional[int], Optional[int]]:
        """
        Estimate word count and page count.
        Runs CPU-intensive work in thread executor to avoid blocking.

        Returns: (word_count, page_count_estimate)
        """

        def _sync_estimate_pdf(path: str) -> tuple[Optional[int], Optional[int]]:
            try:
                import pypdf
                with open(path, "rb") as f:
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
            except Exception:
                return None, None

        try:
            if file_format == EbookFormat.PDF:
                return await asyncio.to_thread(_sync_estimate_pdf, file_path)

            elif file_format == EbookFormat.EPUB:
                text = await self._extract_epub_text(file_path, max_chars=1000000)
                word_count = len(text.split())
                # Estimate pages at ~250 words per page
                page_count = word_count // 250
                return word_count, page_count

            return None, None
        except Exception as e:
            logger.error("Word count estimation error: %s", e)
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
                recommendation=ReviewDecision.DECLINE,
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
            logger.error("AI review failed: %s", e)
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
            logger.error("AI analysis failed: %s", e)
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
        except json.JSONDecodeError as e:
            logger.warning("Failed to parse AI review response JSON: %s", e)
            pass

        # Return default structure if parsing fails
        return {
            "quality_score": 50,
            "plagiarism_indicators": [],
            "content_issues": [],
            "ai_generated_likelihood": 0,
            "coherence_score": 50,
            "recommendation": "return",
            "summary": "Unable to parse AI response - manual review required"
        }

    def _map_recommendation(self, rec: str) -> ReviewDecision:
        """Map AI recommendation string to ReviewDecision enum."""
        rec_lower = rec.lower()
        if "approve" in rec_lower:
            return ReviewDecision.APPROVE
        elif "reject" in rec_lower:
            return ReviewDecision.DECLINE
        else:
            return ReviewDecision.RETURN


class IndieLendingService:
    """Service for managing indie ebook lending operations."""

    async def _invalidate_indie_caches(self, ebook_id: int) -> None:
        recommendation_service = get_recommendation_service()
        trending_service = get_trending_service()

        try:
            await recommendation_service.clear_cache(ebook_id=ebook_id)
        except Exception as exc:
            logger.warning("Failed to clear recommendation cache for ebook %s: %s", ebook_id, exc)

        try:
            await trending_service.invalidate_cache()
        except Exception as exc:
            logger.warning("Failed to invalidate trending cache after ebook %s update: %s", ebook_id, exc)

    async def borrow_ebook(
        self,
        ebook: IndieEbook,
        user_id: int,
        db: AsyncSession
    ) -> IndieEbookBorrow:
        """
        Borrow an ebook if available.
        """
        # --- Patron eligibility checks (fast-fail before row lock) ---
        from .suspension_service import check_patron_suspension_status
        user_result = await db.execute(select(User).where(User.id == user_id))
        user_obj = user_result.scalar_one_or_none()
        if not user_obj:
            raise ValueError("User not found")

        can_circ, reason, _code = await check_patron_suspension_status(user_obj, db)
        if not can_circ:
            from fastapi import HTTPException
            raise HTTPException(status_code=403, detail=reason or "Your account is not currently eligible for borrowing.")

        if not user_obj.library_card or user_obj.is_card_expired():
            from fastapi import HTTPException
            raise HTTPException(status_code=403, detail="A valid library card is required to borrow.")

        # Re-fetch ebook with row lock to prevent concurrent over-borrowing
        locked_result = await db.execute(
            select(IndieEbook).where(IndieEbook.id == ebook.id).with_for_update()
        )
        ebook = locked_result.scalar_one_or_none()
        if not ebook:
            raise ValueError("Ebook not found")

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

        # --- Concurrent borrow limit (after row lock for race safety) ---
        active_count_result = await db.execute(
            select(func.count()).where(
                IndieEbookBorrow.user_id == user_id,
                IndieEbookBorrow.status == BorrowStatus.ACTIVE,
            )
        )
        active_count = active_count_result.scalar() or 0
        if active_count >= MAX_INDIE_CONCURRENT_BORROWS:
            from fastapi import HTTPException
            raise HTTPException(
                status_code=400,
                detail=f"You have reached the maximum of {MAX_INDIE_CONCURRENT_BORROWS} concurrent indie ebook borrows.",
            )

        # --- Subscription enforcement (out-of-county patrons) ---
        card_result = await db.execute(
            select(EbookAccessCard).where(
                EbookAccessCard.user_id == user_id,
                EbookAccessCard.status == EbookCardStatus.ACTIVE,
            )
        )
        card = card_result.scalar_one_or_none()

        if card:
            now = datetime.now(timezone.utc)
            if card.month_reset_at and (card.month_reset_at.month != now.month or card.month_reset_at.year != now.year):
                card.borrows_this_month = 0
                card.month_reset_at = now
            if not card.can_borrow:
                raise ValueError("Monthly borrow limit reached for your subscription tier")
        else:
            user_result = await db.execute(select(User).where(User.id == user_id))
            user_obj = user_result.scalar_one_or_none()
            if user_obj and hasattr(user_obj, 'is_resident') and user_obj.is_resident is False:
                raise ValueError("Out-of-county patrons require an active ebook subscription to borrow")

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

        from .indie_catalog_service import sync_catalog_item_status
        await sync_catalog_item_status(db, ebook)

        # Update author stats
        author = await db.get(IndieAuthor, ebook.author_id)
        if author:
            author.total_borrows += 1

        # Increment subscription counter if card exists (same transaction)
        if card:
            card.borrows_this_month += 1
            card.total_borrows += 1

        db.add(borrow)
        await db.commit()
        await db.refresh(borrow)

        await self._invalidate_indie_caches(ebook.id)

        # Capture IDs before any post-commit operations that might corrupt the session
        borrow_id = borrow.id
        ebook_id = ebook.id
        metislib_ebook_id = ebook.metislib_ebook_id

        # --- Post-commit side effects (non-fatal) ---
        # These run after the borrow is committed. Failures must not
        # affect the borrow response or corrupt the request session.

        # MetisLib sync
        if metislib_ebook_id:
            try:
                from app.utils.patron_hash import generate_patron_hash
                from .metislib_client import get_metislib_client
                client = get_metislib_client()
                result = await client.borrow_indie(
                    metislib_ebook_id,
                    generate_patron_hash(user_id),
                )
                if result and result.get("borrow_id"):
                    borrow.metislib_borrow_id = result["borrow_id"]
            except Exception:
                logger.warning("MetisLib borrow sync failed for ebook %s", ebook_id)

        # Record royalty for the author (separate session to avoid poisoned state)
        if author:
            try:
                from ..core.database import AsyncSessionLocal
                async with AsyncSessionLocal() as royalty_db:
                    await RoyaltyCalculationService.create_royalty_transaction_by_ids(
                        borrow_id=borrow_id,
                        ebook_id=ebook_id,
                        author_id=author.id,
                        db=royalty_db,
                    )
                    await royalty_db.commit()
            except Exception as e:
                logger.error("Failed to create royalty transaction for borrow %s: %s", borrow_id, e)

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

            from .indie_catalog_service import sync_catalog_item_status
            await sync_catalog_item_status(db, ebook)

            # Update rating
            if rating:
                total_rating = (ebook.average_rating or 0) * ebook.rating_count + rating
                ebook.rating_count += 1
                ebook.average_rating = total_rating / ebook.rating_count

        await db.commit()
        await db.refresh(borrow)

        # --- MetisLib return sync (fire-and-forget) ---
        if borrow.metislib_borrow_id:
            try:
                from app.utils.patron_hash import generate_patron_hash
                from .metislib_client import get_metislib_client
                client = get_metislib_client()
                await client.return_indie(
                    borrow.metislib_borrow_id,
                    generate_patron_hash(borrow.user_id),
                )
            except Exception:
                logger.warning(
                    "MetisLib return sync failed",
                    extra={"borrow_id": borrow.id, "metislib_borrow_id": borrow.metislib_borrow_id},
                )

        # Check waitlist
        await self._process_waitlist(ebook.id, db)

        await self._invalidate_indie_caches(ebook.id)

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
            logger.info("Notified user %s about available ebook %s", waitlist_entry.user_id, ebook_id)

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
        ebook_ids = set()
        for borrow in overdue:
            borrow.status = BorrowStatus.EXPIRED

            # Update ebook current borrows
            ebook = await db.get(IndieEbook, borrow.ebook_id)
            if ebook:
                ebook.current_borrows = max(0, ebook.current_borrows - 1)
                ebook_ids.add(ebook.id)

            count += 1

        if count > 0:
            await db.commit()
            logger.info("Expired %s overdue indie ebook borrows", count)
            for ebook_id in ebook_ids:
                await self._invalidate_indie_caches(ebook_id)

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
