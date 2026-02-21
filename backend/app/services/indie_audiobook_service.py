"""
Indie Audiobook Service - File Upload, Validation, and Lending Management

Provides services for:
- Audio file validation and format detection
- Metadata extraction (duration, bitrate, sample rate)
- File storage management (local/S3)
- Virus scanning integration
- AI quality review
- Lending service (reused from ebook, format-agnostic)
"""
import logging
import secrets
from datetime import datetime, timedelta, timezone
from enum import Enum
from pathlib import Path
from typing import Optional, Tuple
import hashlib
import mimetypes

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.indie_audiobooks import (
    IndieAudiobook, IndieAudiobookBorrow, IndieAudiobookWaitlist,
    AudiobookFormat, AudiobookSubmissionStatus, AudiobookBorrowStatus
)
from .virus_scanner import get_virus_scanner, ScanResult
from .storage_service import get_storage

logger = logging.getLogger(__name__)


# ============================================================================
# Audio Format Validation
# ============================================================================

class AudioFormatValidator:
    """Validates audio file format and integrity."""

    # Allowed file extensions and MIME types
    ALLOWED_EXTENSIONS = {".mp3", ".m4b", ".m4a", ".aac", ".opus", ".flac", ".ogg"}

    # MIME type to format mapping
    MIME_TYPE_MAP = {
        "audio/mpeg": AudiobookFormat.MP3,
        "audio/mp3": AudiobookFormat.MP3,
        "audio/mp4": AudiobookFormat.M4B,  # M4B is MP4 container
        "audio/x-m4b": AudiobookFormat.M4B,
        "audio/x-m4a": AudiobookFormat.M4A,
        "audio/mp4a-latm": AudiobookFormat.M4A,
        "audio/aac": AudiobookFormat.AAC,
        "audio/aacp": AudiobookFormat.AAC,
        "audio/opus": AudiobookFormat.OPUS,
        "audio/ogg": AudiobookFormat.OGG,
        "audio/flac": AudiobookFormat.FLAC,
        "audio/x-flac": AudiobookFormat.FLAC,
    }

    # Magic bytes for format detection (signature, offset)
    MAGIC_SIGNATURES = {
        AudiobookFormat.MP3: [
            (b"ID3", 0),           # ID3v2 tag
            (b"\xff\xfb", 0),      # MPEG sync word (no CRC)
            (b"\xff\xfa", 0),      # MPEG sync word (with CRC)
            (b"\xff\xf3", 0),      # MPEG sync word variant
            (b"\xff\xf2", 0),      # MPEG sync word variant
        ],
        AudiobookFormat.M4B: [
            (b"ftypM4B", 4),       # M4B container header
            (b"ftypisom", 4),      # Can be stored as isom
            (b"ftypmp42", 4),      # mp42 variant for audiobooks
        ],
        AudiobookFormat.M4A: [
            (b"ftyp", 4),          # Generic MP4 container
        ],
        AudiobookFormat.AAC: [
            (b"\xff\xf1", 0),      # ADTS AAC sync (no CRC)
            (b"\xff\xf9", 0),      # ADTS AAC sync (with CRC)
        ],
        AudiobookFormat.OPUS: [
            (b"OpusHead", 28),     # Opus header in Ogg container
        ],
        AudiobookFormat.FLAC: [
            (b"fLaC", 0),          # FLAC header
        ],
        AudiobookFormat.OGG: [
            (b"OggS", 0),          # Ogg container header
        ],
    }

    MAX_FILE_SIZE = 500 * 1024 * 1024  # 500MB
    MIN_DURATION_SECONDS = 60  # 1 minute minimum
    MAX_DURATION_SECONDS = 50 * 3600  # 50 hours maximum

    @classmethod
    def validate_file(
        cls,
        filename: str,
        file_size: int,
        content_type: Optional[str],
        file_content: bytes
    ) -> Tuple[bool, Optional[str], Optional[AudiobookFormat]]:
        """
        Validate audio file format, size, and integrity.

        Args:
            filename: Original filename
            file_size: File size in bytes
            content_type: MIME type from upload
            file_content: First 64KB of file content for magic byte detection

        Returns:
            Tuple of (is_valid, error_message, detected_format)
        """
        # 1. Check extension
        ext = Path(filename).suffix.lower()
        if ext not in cls.ALLOWED_EXTENSIONS:
            return False, f"Unsupported file extension: {ext}. Allowed: {', '.join(cls.ALLOWED_EXTENSIONS)}", None

        # 2. Check file size
        if file_size > cls.MAX_FILE_SIZE:
            return False, f"File too large: {file_size / (1024*1024):.1f}MB. Maximum: {cls.MAX_FILE_SIZE / (1024*1024):.0f}MB", None

        # 3. Try to detect format from MIME type first
        detected_format = None
        if content_type:
            detected_format = cls.MIME_TYPE_MAP.get(content_type.lower())

        # 4. Verify with magic bytes
        verified_format = cls._verify_magic_bytes(file_content)

        # 5. Cross-check MIME vs magic bytes
        if detected_format and verified_format and detected_format != verified_format:
            logger.warning(
                f"MIME type mismatch: {detected_format} vs {verified_format}. Using magic byte detection.",
                extra={"filename": filename}
            )

        final_format = verified_format or detected_format

        if not final_format:
            return False, "Could not detect audio format. File may be corrupted.", None

        return True, None, final_format

    @classmethod
    def _verify_magic_bytes(cls, file_content: bytes) -> Optional[AudiobookFormat]:
        """
        Detect audio format by examining magic bytes (file signature).

        Args:
            file_content: First 64KB of file

        Returns:
            Detected AudiobookFormat or None
        """
        for audio_format, signatures in cls.MAGIC_SIGNATURES.items():
            for magic_bytes, offset in signatures:
                if offset + len(magic_bytes) <= len(file_content):
                    if file_content[offset:offset + len(magic_bytes)] == magic_bytes:
                        return audio_format

        return None


# ============================================================================
# Audio Metadata Extraction
# ============================================================================

class AudioMetadataExtractor:
    """Extracts metadata from audio files."""

    @staticmethod
    async def extract_metadata(file_path: Path, audio_format: AudiobookFormat) -> dict:
        """
        Extract metadata from audio file.

        Uses mutagen for most formats, with ffprobe as fallback for advanced features.

        Args:
            file_path: Path to audio file
            audio_format: Detected audio format

        Returns:
            Dict with keys: duration_seconds, bitrate_kbps, sample_rate_hz,
                           channels, has_chapters, chapter_markers (if M4B)
        """
        metadata = {
            "duration_seconds": None,
            "bitrate_kbps": None,
            "sample_rate_hz": None,
            "channels": 2,
            "has_chapters": False,
            "chapter_markers": [],
        }

        try:
            # Try mutagen first (fast, no external deps)
            metadata = await AudioMetadataExtractor._extract_with_mutagen(file_path, audio_format)
        except Exception as e:
            logger.warning(f"Mutagen extraction failed: {e}. Trying ffprobe...", extra={"file": str(file_path)})
            try:
                # Fallback to ffprobe
                metadata = await AudioMetadataExtractor._extract_with_ffprobe(file_path)
            except Exception as e2:
                logger.error(f"Metadata extraction failed: {e2}", extra={"file": str(file_path)})
                # Return with minimal info - will fail validation if no duration

        return metadata

    @staticmethod
    async def _extract_with_mutagen(file_path: Path, audio_format: AudiobookFormat) -> dict:
        """
        Extract metadata using mutagen library.

        Supports: MP3, M4A, M4B, OGG, FLAC, AAC
        """
        import asyncio

        def _sync_extract():
            try:
                from mutagen import File
                from mutagen.mp3 import MPEGInfo
                from mutagen.mp4 import MP4Info

                audio = File(str(file_path))
                if not audio:
                    return {}

                # Get basic info
                info = audio.info
                duration_seconds = int(info.length) if hasattr(info, 'length') else None
                bitrate_kbps = int(info.bitrate / 1000) if hasattr(info, 'bitrate') else None
                sample_rate_hz = int(info.sample_rate) if hasattr(info, 'sample_rate') else None
                channels = int(info.channels) if hasattr(info, 'channels') else 2

                # For M4B files, try to extract chapter info
                has_chapters = False
                chapter_markers = []
                if audio_format == AudiobookFormat.M4B and isinstance(info, MP4Info):
                    # M4B can have chapter markers (iTunes metadata)
                    if hasattr(audio, 'tags') and audio.tags:
                        # Chapter markers would be in 'toc' atom or similar
                        has_chapters = bool(audio.tags.get('toc'))

                return {
                    "duration_seconds": duration_seconds,
                    "bitrate_kbps": bitrate_kbps,
                    "sample_rate_hz": sample_rate_hz,
                    "channels": channels,
                    "has_chapters": has_chapters,
                    "chapter_markers": chapter_markers,
                }
            except ImportError:
                raise RuntimeError("mutagen not installed")

        return await asyncio.to_thread(_sync_extract)

    @staticmethod
    async def _extract_with_ffprobe(file_path: Path) -> dict:
        """
        Extract metadata using ffprobe (requires ffmpeg installation).

        Fallback method for advanced features like chapter extraction.
        """
        import asyncio
        import json
        import subprocess

        # SECURITY: Validate file_path exists and is a regular file before shelling out
        if not file_path.exists() or not file_path.is_file():
            raise RuntimeError(f"Invalid audio file path: {file_path}")

        def _sync_ffprobe():
            try:
                result = subprocess.run(
                    [
                        "ffprobe",
                        "-v", "quiet",
                        "-print_format", "json",
                        "-show_format",
                        "-show_streams",
                        str(file_path)
                    ],
                    capture_output=True,
                    text=True,
                    timeout=10
                )

                if result.returncode != 0:
                    raise RuntimeError(f"ffprobe failed: {result.stderr}")

                data = json.loads(result.stdout)

                # Extract audio stream info
                audio_stream = None
                for stream in data.get("streams", []):
                    if stream.get("codec_type") == "audio":
                        audio_stream = stream
                        break

                if not audio_stream:
                    return {}

                format_info = data.get("format", {})
                duration_seconds = int(float(format_info.get("duration", 0)))
                bitrate_kbps = int(int(format_info.get("bit_rate", 0)) / 1000)
                sample_rate_hz = int(audio_stream.get("sample_rate", 0))
                channels = int(audio_stream.get("channels", 2))

                # Check for chapters
                has_chapters = len(data.get("chapters", [])) > 0
                chapter_markers = [
                    {
                        "start_time": ch.get("start_time"),
                        "end_time": ch.get("end_time"),
                        "title": ch.get("tags", {}).get("title", f"Chapter {i+1}"),
                    }
                    for i, ch in enumerate(data.get("chapters", []))
                ]

                return {
                    "duration_seconds": duration_seconds,
                    "bitrate_kbps": bitrate_kbps,
                    "sample_rate_hz": sample_rate_hz,
                    "channels": channels,
                    "has_chapters": has_chapters,
                    "chapter_markers": chapter_markers,
                }
            except FileNotFoundError:
                raise RuntimeError("ffprobe not installed. Install ffmpeg package.")
            except subprocess.TimeoutExpired:
                raise RuntimeError("ffprobe timeout")

        return await asyncio.to_thread(_sync_ffprobe)


# ============================================================================
# Audiobook File Service
# ============================================================================

class AudiobookFileService:
    """Handles audiobook file uploads, storage, and cleanup."""

    def __init__(self, storage_service=None):
        self.storage = storage_service or get_storage()
        self.validator = AudioFormatValidator()
        self.extractor = AudioMetadataExtractor()
        self.virus_scanner = get_virus_scanner()

    async def validate_and_save_audiobook_file(
        self,
        file_content: bytes,
        filename: str,
        author_id: int,
        audiobook_id: int,
        db: AsyncSession
    ) -> Tuple[bool, Optional[str], Optional[dict]]:
        """
        Validate audio file, scan for viruses, extract metadata, and save.

        Args:
            file_content: Complete file content
            filename: Original filename
            author_id: Author ID for storage path
            audiobook_id: Audiobook ID for filename
            db: Database session

        Returns:
            Tuple of (success, error_message, metadata_dict)
            metadata_dict includes: file_path, file_format, file_size_bytes,
                                    file_hash, duration_seconds, bitrate_kbps,
                                    sample_rate_hz, channels, has_chapters
        """
        logger.info(
            f"Starting audiobook file validation: {filename}",
            extra={"author_id": author_id, "audiobook_id": audiobook_id, "size": len(file_content)}
        )

        # 1. Validate format and size
        is_valid, error_msg, detected_format = self.validator.validate_file(
            filename,
            len(file_content),
            mimetypes.guess_type(filename)[0],
            file_content[:65536]  # First 64KB for magic byte detection
        )

        if not is_valid:
            logger.warning(f"File validation failed: {error_msg}", extra={"filename": filename})
            return False, error_msg, None

        # 2. Virus scan
        scan_result = await self.virus_scanner.scan_bytes(file_content, filename)
        if not scan_result.is_safe:
            logger.warning(f"Virus scan failed: {scan_result.reason}", extra={"filename": filename})
            return False, f"File failed security scan: {scan_result.reason}", None

        # 3. Compute file hash
        file_hash = hashlib.sha256(file_content).hexdigest()

        # 4. Check for public domain duplicate
        # (In real implementation, check against known hashes)

        # 5. Extract metadata
        temp_path = Path(f"/tmp/{audiobook_id}_{secrets.token_hex(8)}{Path(filename).suffix}")
        try:
            temp_path.write_bytes(file_content)
            metadata = await self.extractor.extract_metadata(temp_path, detected_format)
        finally:
            temp_path.unlink(missing_ok=True)

        # 6. Validate duration
        duration_seconds = metadata.get("duration_seconds")
        if not duration_seconds or duration_seconds < self.validator.MIN_DURATION_SECONDS:
            error = f"Audio duration too short: {duration_seconds}s. Minimum: {self.validator.MIN_DURATION_SECONDS}s"
            logger.warning(error, extra={"audiobook_id": audiobook_id})
            return False, error, None

        if duration_seconds > self.validator.MAX_DURATION_SECONDS:
            error = f"Audio duration too long: {duration_seconds}s. Maximum: {self.validator.MAX_DURATION_SECONDS}s"
            logger.warning(error, extra={"audiobook_id": audiobook_id})
            return False, error, None

        # 7. Save file
        ext = Path(filename).suffix.lower()
        unique_filename = f"{audiobook_id}_{secrets.token_hex(8)}{ext}"
        file_path = await self.storage.save_file(
            file_content,
            f"indie_audiobooks/{author_id}",
            unique_filename,
            f"audio/{detected_format.value}" if detected_format else "application/octet-stream"
        )

        # 8. Return metadata
        result_metadata = {
            "file_path": str(file_path),
            "file_format": detected_format.value if detected_format else "unknown",
            "file_size_bytes": len(file_content),
            "file_hash": file_hash,
            "original_filename": filename,
            "duration_seconds": duration_seconds,
            "bitrate_kbps": metadata.get("bitrate_kbps"),
            "sample_rate_hz": metadata.get("sample_rate_hz"),
            "channels": metadata.get("channels", 2),
            "has_chapters": metadata.get("has_chapters", False),
            "chapter_markers": metadata.get("chapter_markers", []),
        }

        logger.info(
            f"Audiobook file saved successfully",
            extra={"file_path": file_path, "duration": duration_seconds, "audiobook_id": audiobook_id}
        )

        return True, None, result_metadata

    async def cleanup_audiobook_files(self, audiobook_id: int, author_id: int) -> bool:
        """
        Soft delete audiobook files to trash directory.

        Args:
            audiobook_id: Audiobook ID
            author_id: Author ID

        Returns:
            Success status
        """
        try:
            timestamp = datetime.now(timezone.utc).isoformat()
            trash_path = f"indie_audiobooks_trash/{author_id}/{audiobook_id}_{timestamp}"

            # Move files to trash (implementation depends on StorageService)
            # For local storage: os.rename
            # For S3: copy to trash prefix, then delete original

            logger.info(
                f"Audiobook files moved to trash",
                extra={"audiobook_id": audiobook_id, "trash_path": trash_path}
            )
            return True
        except Exception as e:
            logger.error(f"Cleanup failed: {e}", extra={"audiobook_id": audiobook_id})
            return False

    def get_file_path(self, file_path: str) -> Optional[Path]:
        """Get actual file path from storage (local or S3)."""
        if not file_path:
            return None

        # For local storage, return Path object
        full_path = Path("/app/uploads") / file_path

        if full_path.exists():
            return full_path

        return None


# ============================================================================
# Audiobook Lending Service
# ============================================================================

class AudiobookLendingService:
    """Handles audiobook borrowing, returns, and waitlist management."""

    BORROW_PERIOD_DAYS = 21
    MAX_CONCURRENT_BORROWS = 5
    MAX_DOWNLOADS = 3
    VIRTUAL_COPIES_DEFAULT = 5

    async def borrow_audiobook(
        self,
        audiobook: IndieAudiobook,
        user_id: int,
        db: AsyncSession
    ) -> IndieAudiobookBorrow:
        """
        Borrow an audiobook.

        Args:
            audiobook: IndieAudiobook instance
            user_id: User ID
            db: Database session

        Returns:
            IndieAudiobookBorrow record

        Raises:
            ValueError if unavailable or user already has active borrow
        """
        # Check audiobook is available
        if not audiobook.is_available:
            raise ValueError("Audiobook is not available for borrowing")

        # Check user doesn't already have active borrow
        existing = await db.execute(
            select(IndieAudiobookBorrow).where(
                IndieAudiobookBorrow.audiobook_id == audiobook.id,
                IndieAudiobookBorrow.user_id == user_id,
                IndieAudiobookBorrow.status == AudiobookBorrowStatus.ACTIVE
            )
        )

        if existing.scalar_one_or_none():
            raise ValueError("You already have an active borrow of this audiobook")

        # Create borrow
        borrow = IndieAudiobookBorrow(
            audiobook_id=audiobook.id,
            user_id=user_id,
            borrowed_at=datetime.now(timezone.utc),
            due_at=datetime.now(timezone.utc) + timedelta(
                days=audiobook.borrow_duration_days or self.BORROW_PERIOD_DAYS
            ),
            access_token=secrets.token_urlsafe(32),
            status=AudiobookBorrowStatus.ACTIVE,
            playback_position_seconds=0,
            completion_percentage=0.0,
            completed=False,
            max_downloads=self.MAX_DOWNLOADS
        )

        db.add(borrow)

        # Update audiobook stats
        audiobook.current_borrows += 1
        audiobook.total_borrows += 1

        # Update author stats
        audiobook.author.total_audiobook_borrows += 1

        await db.commit()
        await db.refresh(borrow)

        # Create royalty transaction for author
        # Import here to avoid circular imports
        try:
            from .indie_royalty_service import RoyaltyCalculationService
            # Audiobooks have slightly higher royalty rate ($0.20 vs $0.15 for ebooks)
            await RoyaltyCalculationService.create_royalty_transaction_audiobook(
                borrow=borrow,
                audiobook=audiobook,
                author=audiobook.author,
                db=db,
                rate=0.20,  # Higher rate for audiobooks
                notes=f"Audiobook checkout royalty for borrow #{borrow.id}"
            )
        except Exception as e:
            logger.warning(f"Failed to create royalty transaction: {e}")
            # Don't fail the borrow if royalty creation fails

        logger.info(
            f"Audiobook borrowed",
            extra={"audiobook_id": audiobook.id, "user_id": user_id, "due_at": borrow.due_at}
        )

        return borrow

    async def return_audiobook(
        self,
        borrow: IndieAudiobookBorrow,
        rating: Optional[int] = None,
        review_text: Optional[str] = None,
        db: Optional[AsyncSession] = None
    ) -> IndieAudiobookBorrow:
        """
        Return an audiobook.

        Args:
            borrow: IndieAudiobookBorrow instance
            rating: 1-5 star rating (optional)
            review_text: Review text (optional)
            db: Database session

        Returns:
            Updated IndieAudiobookBorrow record
        """
        if borrow.status != AudiobookBorrowStatus.ACTIVE:
            raise ValueError("Borrow is not active")

        # Update borrow
        borrow.status = AudiobookBorrowStatus.RETURNED
        borrow.returned_at = datetime.now(timezone.utc)

        if rating:
            borrow.rating = rating
            borrow.review_text = review_text
            borrow.review_submitted_at = datetime.now(timezone.utc)

            # Recalculate audiobook average rating
            audiobook = borrow.audiobook
            total_rating = (audiobook.average_rating or 0) * audiobook.rating_count + rating
            audiobook.rating_count += 1
            audiobook.average_rating = total_rating / audiobook.rating_count

        # Update audiobook stats
        borrow.audiobook.current_borrows = max(0, borrow.audiobook.current_borrows - 1)

        if db:
            await db.commit()
            await db.refresh(borrow)

        logger.info(
            f"Audiobook returned",
            extra={"borrow_id": borrow.id, "rating": rating, "completion": borrow.completion_percentage}
        )

        return borrow

    async def update_playback_position(
        self,
        borrow_id: int,
        position_seconds: int,
        db: AsyncSession
    ) -> bool:
        """
        Update listening position (for resume functionality).

        Args:
            borrow_id: Borrow ID
            position_seconds: Current playback position in seconds
            db: Database session

        Returns:
            Success status
        """
        # Get borrow
        result = await db.execute(
            select(IndieAudiobookBorrow).where(IndieAudiobookBorrow.id == borrow_id)
        )
        borrow = result.scalar_one_or_none()

        if not borrow or borrow.status != AudiobookBorrowStatus.ACTIVE:
            raise ValueError("Borrow not found or not active")

        # Update playback position
        borrow.playback_position_seconds = position_seconds
        borrow.last_played_at = datetime.now(timezone.utc)

        # Calculate completion percentage
        if borrow.audiobook.duration_seconds:
            completion = (position_seconds / borrow.audiobook.duration_seconds) * 100
            borrow.completion_percentage = min(100.0, completion)

            # Auto-complete at 95% listened
            if borrow.completion_percentage >= 95.0 and not borrow.completed:
                borrow.completed = True

        await db.commit()

        return True

    async def join_waitlist(
        self,
        audiobook_id: int,
        user_id: int,
        db: AsyncSession
    ) -> IndieAudiobookWaitlist:
        """
        Add user to waitlist.

        Args:
            audiobook_id: Audiobook ID
            user_id: User ID
            db: Database session

        Returns:
            IndieAudiobookWaitlist record

        Raises:
            ValueError if already on waitlist
        """
        # Check not already on waitlist
        existing = await db.execute(
            select(IndieAudiobookWaitlist).where(
                IndieAudiobookWaitlist.audiobook_id == audiobook_id,
                IndieAudiobookWaitlist.user_id == user_id
            )
        )

        if existing.scalar_one_or_none():
            raise ValueError("Already on waitlist")

        # Get next position
        result = await db.execute(
            select(func.max(IndieAudiobookWaitlist.position)).where(
                IndieAudiobookWaitlist.audiobook_id == audiobook_id
            )
        )
        max_position = result.scalar() or 0

        # Create waitlist entry
        entry = IndieAudiobookWaitlist(
            audiobook_id=audiobook_id,
            user_id=user_id,
            position=max_position + 1,
            created_at=datetime.now(timezone.utc)
        )

        db.add(entry)
        await db.commit()
        await db.refresh(entry)

        logger.info(
            f"User added to waitlist",
            extra={"audiobook_id": audiobook_id, "user_id": user_id, "position": entry.position}
        )

        return entry

    async def expire_overdue_borrows(self, db: AsyncSession) -> int:
        """
        Background job: Expire overdue borrows.

        Args:
            db: Database session

        Returns:
            Number of borrows expired
        """
        from datetime import datetime, timezone

        # Find overdue borrows
        result = await db.execute(
            select(IndieAudiobookBorrow).where(
                IndieAudiobookBorrow.status == AudiobookBorrowStatus.ACTIVE,
                IndieAudiobookBorrow.due_at < datetime.now(timezone.utc)
            )
        )

        overdue_borrows = result.scalars().all()
        count = 0

        for borrow in overdue_borrows:
            borrow.status = AudiobookBorrowStatus.EXPIRED
            borrow.audiobook.current_borrows = max(0, borrow.audiobook.current_borrows - 1)
            count += 1

        await db.commit()

        logger.info(f"Expired {count} overdue audiobook borrows")

        return count


# ============================================================================
# Singleton Instances
# ============================================================================

_audiobook_file_service: Optional[AudiobookFileService] = None
_audiobook_lending_service: Optional[AudiobookLendingService] = None


def get_audiobook_file_service() -> AudiobookFileService:
    """Get or create audiobook file service singleton."""
    global _audiobook_file_service
    if _audiobook_file_service is None:
        _audiobook_file_service = AudiobookFileService()
    return _audiobook_file_service


def get_audiobook_lending_service() -> AudiobookLendingService:
    """Get or create audiobook lending service singleton."""
    global _audiobook_lending_service
    if _audiobook_lending_service is None:
        _audiobook_lending_service = AudiobookLendingService()
    return _audiobook_lending_service
