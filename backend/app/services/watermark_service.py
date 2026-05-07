# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Social DRM watermarking service for indie ebooks.

Embeds invisible watermarks into EPUB and PDF files at download time.
No encryption, no access restriction — just forensic traceability.
"""
import hashlib
import io
import logging
import uuid
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.config import get_settings
from ..models.watermark_record import WatermarkRecord

logger = logging.getLogger(__name__)


class WatermarkService:
    """Applies invisible watermarks to ebook files and provides forensic trace."""

    def _generate_watermark_id(self, borrow_id: int, user_id: int, ebook_id: int) -> str:
        settings = get_settings()
        salt = settings.watermark_secret_salt
        raw = f"{salt}:{borrow_id}:{user_id}:{ebook_id}:{uuid.uuid4().hex[:8]}"
        return hashlib.sha256(raw.encode()).hexdigest()[:32]

    def _sha256(self, data: bytes) -> str:
        return hashlib.sha256(data).hexdigest()

    async def watermark_epub(self, file_bytes: bytes, watermark_id: str) -> bytes:
        """Embed watermark in EPUB via OPF metadata and hidden HTML span."""
        try:
            from ebooklib import epub

            book = epub.read_epub(io.BytesIO(file_bytes))

            # Add watermark to OPF metadata
            book.add_metadata("DC", "identifier", watermark_id, {"id": "wm-trace"})

            # Add hidden span to each HTML document
            wm_html = f'<span style="font-size:0;color:transparent;position:absolute" data-wm="{watermark_id}"></span>'
            for item in book.get_items():
                if hasattr(item, 'get_content') and item.media_type == 'application/xhtml+xml':
                    content = item.get_content().decode('utf-8', errors='replace')
                    if '</body>' in content:
                        content = content.replace('</body>', f'{wm_html}</body>')
                        item.set_content(content.encode('utf-8'))

            output = io.BytesIO()
            epub.write_epub(output, book)
            return output.getvalue()
        except ImportError:
            logger.warning("ebooklib not installed, skipping EPUB watermark")
            return file_bytes
        except Exception as e:
            logger.error("EPUB watermark failed: %s", e)
            return file_bytes

    async def watermark_pdf(self, file_bytes: bytes, watermark_id: str) -> bytes:
        """Embed watermark in PDF via XMP metadata."""
        try:
            import pikepdf

            pdf = pikepdf.open(io.BytesIO(file_bytes))

            # Add watermark to XMP metadata
            with pdf.open_metadata() as meta:
                meta["dc:identifier"] = watermark_id
                meta["xmp:Identifier"] = watermark_id

            output = io.BytesIO()
            pdf.save(output)
            return output.getvalue()
        except ImportError:
            logger.warning("pikepdf not installed, skipping PDF watermark")
            return file_bytes
        except Exception as e:
            logger.error("PDF watermark failed: %s", e)
            return file_bytes

    async def apply_and_record(
        self,
        file_bytes: bytes,
        file_format: str,
        borrow_id: int,
        user_id: int,
        ebook_id: int,
        patron_hash: str,
        db: AsyncSession,
    ) -> tuple[bytes, str]:
        """Apply watermark and record it in the database. Returns (watermarked_bytes, watermark_id)."""
        settings = get_settings()
        if not settings.watermark_enabled:
            return file_bytes, ""

        watermark_id = self._generate_watermark_id(borrow_id, user_id, ebook_id)
        original_sha256 = self._sha256(file_bytes)

        if file_format.lower() in ("epub", "application/epub+zip"):
            watermarked = await self.watermark_epub(file_bytes, watermark_id)
        elif file_format.lower() in ("pdf", "application/pdf"):
            watermarked = await self.watermark_pdf(file_bytes, watermark_id)
        else:
            return file_bytes, ""

        file_sha256 = self._sha256(watermarked)

        record = WatermarkRecord(
            borrow_id=borrow_id,
            user_id=user_id,
            ebook_id=ebook_id,
            watermark_id=watermark_id,
            patron_hash=patron_hash,
            library_id=getattr(settings, 'library_id', None),
            file_sha256=file_sha256,
            original_sha256=original_sha256,
            file_format=file_format,
            borrow_timestamp=datetime.now(timezone.utc),
        )
        db.add(record)
        await db.commit()

        logger.info("Watermark %s applied to borrow %d", watermark_id, borrow_id)
        return watermarked, watermark_id

    async def trace_watermark(self, watermark_id: str, db: AsyncSession) -> Optional[WatermarkRecord]:
        """Look up a watermark record by its ID."""
        result = await db.execute(
            select(WatermarkRecord).where(WatermarkRecord.watermark_id == watermark_id)
        )
        return result.scalar_one_or_none()

    def _extract_watermark_epub(self, file_bytes: bytes) -> Optional[str]:
        """Extract watermark ID from EPUB metadata."""
        try:
            from ebooklib import epub
            book = epub.read_epub(io.BytesIO(file_bytes))
            for meta in book.get_metadata("DC", "identifier"):
                val = meta[0] if isinstance(meta, tuple) else meta
                if isinstance(val, str) and len(val) == 32:
                    return val
        except Exception:
            logger.debug("Failed to extract watermark from EPUB", exc_info=True)
        return None

    def _extract_watermark_pdf(self, file_bytes: bytes) -> Optional[str]:
        """Extract watermark ID from PDF XMP metadata."""
        try:
            import pikepdf
            pdf = pikepdf.open(io.BytesIO(file_bytes))
            with pdf.open_metadata() as meta:
                wm = meta.get("xmp:Identifier") or meta.get("dc:identifier")
                if wm and len(str(wm)) == 32:
                    return str(wm)
        except Exception:
            logger.debug("Failed to extract watermark from PDF", exc_info=True)
        return None

    async def trace_file(self, file_bytes: bytes, db: AsyncSession) -> Optional[WatermarkRecord]:
        """Extract watermark from a file and look up the record."""
        from sqlalchemy.orm import selectinload

        wm_id = self._extract_watermark_epub(file_bytes) or self._extract_watermark_pdf(file_bytes)
        if not wm_id:
            return None

        result = await db.execute(
            select(WatermarkRecord)
            .options(selectinload(WatermarkRecord.ebook), selectinload(WatermarkRecord.user))
            .where(WatermarkRecord.watermark_id == wm_id)
        )
        return result.scalar_one_or_none()


# Singleton
_service: WatermarkService | None = None


def get_watermark_service() -> WatermarkService:
    global _service
    if _service is None:
        _service = WatermarkService()
    return _service
