# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""EPUB structural accessibility checker.

Spec Section 4.2 Track 4: Check heading structure, alt text, reading order,
language declaration. Returns score 0-100 + specific issues list.
Only applies to EPUB format — PDFs and other formats return SKIPPED.
"""
from __future__ import annotations

import asyncio
import logging
import re
from pathlib import Path

from .models import TrackResult, TrackStatus
from ...core.config import get_settings

logger = logging.getLogger(__name__)

PENALTY_MINOR = 5
PENALTY_MAJOR = 11


def check_heading_structure(html: str) -> list[dict]:
    from bs4 import BeautifulSoup
    soup = BeautifulSoup(html, "html.parser")
    headings = soup.find_all(re.compile(r'^h[1-6]$'))
    issues = []
    if not headings:
        return []
    h1s = [h for h in headings if h.name == "h1"]
    if not h1s:
        issues.append({
            "type": "heading_structure",
            "severity": "minor",
            "message": "No h1 heading found — documents should start with h1",
        })
    prev_level = 0
    for h in headings:
        level = int(h.name[1])
        text = h.get_text(strip=True)
        if not text:
            issues.append({
                "type": "heading_structure",
                "severity": "minor",
                "message": f"Empty {h.name} heading",
            })
        if prev_level > 0 and level > prev_level + 1:
            issues.append({
                "type": "heading_structure",
                "severity": "minor",
                "message": f"Heading level skip: h{prev_level} → h{level}",
            })
        prev_level = level
    return issues


def check_alt_text(html: str) -> list[dict]:
    from bs4 import BeautifulSoup
    soup = BeautifulSoup(html, "html.parser")
    images = soup.find_all("img")
    issues = []
    for img in images:
        alt = img.get("alt")
        src = img.get("src", "unknown")
        if alt is None:
            issues.append({
                "type": "missing_alt_text",
                "severity": "major",
                "message": f"Image missing alt attribute: {src}",
            })
        elif not alt.strip():
            issues.append({
                "type": "empty_alt_text",
                "severity": "minor",
                "message": f"Image has empty alt text: {src}",
            })
    return issues


def check_language_declaration(html: str) -> list[dict]:
    from bs4 import BeautifulSoup
    soup = BeautifulSoup(html, "html.parser")
    html_tag = soup.find("html")
    issues = []
    if html_tag:
        lang = html_tag.get("lang") or html_tag.get("xml:lang")
        if not lang:
            issues.append({
                "type": "missing_language",
                "severity": "major",
                "message": "HTML element missing lang attribute",
            })
    else:
        issues.append({
            "type": "missing_language",
            "severity": "minor",
            "message": "No html element with lang declaration found",
        })
    return issues


def compute_accessibility_score(issues: list[dict]) -> int:
    if not issues:
        return 100
    penalty = 0
    for issue in issues:
        if issue.get("severity") == "major":
            penalty += PENALTY_MAJOR
        else:
            penalty += PENALTY_MINOR
    return max(0, 100 - penalty)


class AccessibilityService:
    """Check EPUB structural accessibility."""

    async def check(self, file_path: str | None, file_format: str | None) -> TrackResult:
        if not file_path:
            return TrackResult(track="accessibility", status=TrackStatus.SKIPPED, error="No file path")

        fmt = (file_format or "").lower()
        if fmt != "epub":
            return TrackResult(
                track="accessibility",
                status=TrackStatus.SKIPPED,
                error=f"Accessibility check only available for EPUB (got {fmt})",
            )

        try:
            issues = await asyncio.to_thread(self._check_epub, file_path)
            score = compute_accessibility_score(issues)
            settings = get_settings()

            if score >= settings.vetting_accessibility_green:
                status = TrackStatus.PASS
            elif score >= 30:
                status = TrackStatus.FLAG
            else:
                status = TrackStatus.FAIL

            return TrackResult(
                track="accessibility",
                status=status,
                score=float(score),
                details={"issues": issues, "issue_count": len(issues)},
            )
        except Exception as e:
            logger.error("Accessibility check failed for %s: %s", file_path, e)
            return TrackResult(
                track="accessibility",
                status=TrackStatus.ERROR,
                error=str(e),
            )

    def _check_epub(self, file_path: str) -> list[dict]:
        import ebooklib
        from ebooklib import epub

        book = epub.read_epub(file_path)
        all_issues: list[dict] = []

        languages = book.get_metadata("DC", "language")
        if not languages:
            all_issues.append({
                "type": "missing_language",
                "severity": "major",
                "message": "EPUB metadata missing dc:language declaration",
            })

        has_lang_in_content = False
        for item in book.get_items():
            if item.get_type() != ebooklib.ITEM_DOCUMENT:
                continue
            html = item.get_content().decode("utf-8", errors="replace")
            all_issues.extend(check_heading_structure(html))
            all_issues.extend(check_alt_text(html))
            lang_issues = check_language_declaration(html)
            if not lang_issues:
                has_lang_in_content = True
            all_issues.extend(lang_issues)

        if languages and has_lang_in_content:
            all_issues = [i for i in all_issues if i["type"] != "missing_language"]

        return all_issues
