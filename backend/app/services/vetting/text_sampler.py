# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
from __future__ import annotations

import asyncio
import logging
import random
from pathlib import Path

logger = logging.getLogger(__name__)

# Minimum text length before we bother with positional sampling
MIN_LENGTH_FOR_SAMPLING = 6000


def extract_positional_sample(
    full_text: str,
    chunk_size: int = 2000,
) -> str:
    if not full_text:
        return ""

    if len(full_text) < MIN_LENGTH_FOR_SAMPLING:
        return f"[FULL]\n{full_text}"

    start = full_text[:chunk_size]
    mid_point = len(full_text) // 2
    mid_start = max(0, mid_point - chunk_size // 2)
    middle = full_text[mid_start:mid_start + chunk_size]
    end = full_text[-chunk_size:]

    sections = [
        f"[START]\n{start}",
        f"[MIDDLE]\n{middle}",
        f"[END]\n{end}",
    ]

    # Add up to 2 random samples from other positions (if text is long enough)
    text_len = len(full_text)
    if text_len > chunk_size * 5:
        # Pick 2 random positions avoiding start/middle/end zones
        quarter = text_len // 4
        three_quarter = (text_len * 3) // 4
        for label, pos in [("[SAMPLE_1]", quarter), ("[SAMPLE_2]", three_quarter)]:
            # Jitter the position by up to 10%
            jitter = random.randint(-text_len // 20, text_len // 20)
            sample_start = max(0, min(pos + jitter, text_len - chunk_size))
            sample_text = full_text[sample_start:sample_start + chunk_size]
            sections.append(f"{label}\n{sample_text}")

    return "\n\n".join(sections)


async def extract_full_text(file_path: str, file_format: str) -> str:
    try:
        fmt = file_format.lower() if file_format else ""
        if fmt == "pdf":
            return await _extract_pdf_full(file_path)
        elif fmt == "epub":
            return await _extract_epub_full(file_path)
        else:
            logger.warning("Text extraction not supported for format: %s", fmt)
            return ""
    except Exception as e:  # noqa: BLE001  # text extraction over user-supplied PDF/EPUB - empty result not crash
        logger.error("Full text extraction failed for %s: %s", file_path, e)
        return ""


async def _extract_pdf_full(file_path: str) -> str:
    def _sync(path: str) -> str:
        try:
            import pypdf
            parts = []
            with open(path, "rb") as f:
                reader = pypdf.PdfReader(f)
                for page in reader.pages:
                    text = page.extract_text() or ""
                    parts.append(text)
            return "\n".join(parts)
        except Exception:  # noqa: BLE001, S110  # corrupted PDF - return empty sample not propagate
            return ""
    return await asyncio.to_thread(_sync, file_path)


async def _extract_epub_full(file_path: str) -> str:
    def _sync(path: str) -> str:
        try:
            import ebooklib
            from ebooklib import epub
            from bs4 import BeautifulSoup

            book = epub.read_epub(path)
            parts = []
            for item in book.get_items():
                if item.get_type() == ebooklib.ITEM_DOCUMENT:
                    soup = BeautifulSoup(item.get_content(), "html.parser")
                    text = soup.get_text(separator="\n", strip=True)
                    parts.append(text)
            return "\n".join(parts)
        except Exception:  # noqa: BLE001, S110  # corrupted EPUB - return empty sample not propagate
            return ""
    return await asyncio.to_thread(_sync, file_path)
