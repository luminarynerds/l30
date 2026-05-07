#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Generate SVG book jacket covers for indie ebooks and store as data URIs.

Each cover uses a genre-specific color palette with decorative elements,
title text, and author name. Covers are stored in the cover_url column
as data:image/svg+xml URIs so they work everywhere without file uploads.
"""
import asyncio
import sys
import hashlib
import html
from pathlib import Path
from urllib.parse import quote

sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import text
from app.core.database import AsyncSessionLocal

# Genre color palettes: (bg_top, bg_bottom, accent, text_color)
GENRE_PALETTES = {
    "speculative_fiction": ("#2D1B69", "#0F0A2E", "#C084FC", "#F5F0FF"),
    "science_fiction":     ("#0C2461", "#0A1628", "#60A5FA", "#EFF6FF"),
    "literary_fiction":    ("#1E3A2F", "#0F1F18", "#86EFAC", "#F0FFF4"),
    "thriller":            ("#1C1917", "#0C0A09", "#EF4444", "#FFF1F2"),
    "romance":             ("#4C1130", "#2A0A1B", "#F9A8D4", "#FFF1F2"),
    "middle_grade":        ("#1E3A5F", "#0F1D30", "#38BDF8", "#F0F9FF"),
    "cozy_fantasy":        ("#3B2F1E", "#1F1A10", "#FBBF24", "#FFFBEB"),
    "horror":              ("#1A1A2E", "#0A0A14", "#A78BFA", "#EDE9FE"),
}

DEFAULT_PALETTE = ("#1E1A24", "#0F0D14", "#C88080", "#FFF5F5")

# Decorative motifs per genre (simple SVG shapes)
GENRE_MOTIFS = {
    "speculative_fiction": '<circle cx="160" cy="120" r="60" fill="{accent}" opacity="0.08"/><circle cx="160" cy="120" r="40" fill="{accent}" opacity="0.06"/><path d="M120,80 Q160,40 200,80 Q240,120 200,160 Q160,200 120,160 Q80,120 120,80Z" fill="none" stroke="{accent}" stroke-width="0.5" opacity="0.15"/>',
    "science_fiction": '<circle cx="160" cy="100" r="50" fill="none" stroke="{accent}" stroke-width="0.8" opacity="0.12"/><circle cx="160" cy="100" r="35" fill="none" stroke="{accent}" stroke-width="0.5" opacity="0.1"/><line x1="60" y1="180" x2="260" y2="180" stroke="{accent}" stroke-width="0.3" opacity="0.1"/><line x1="60" y1="190" x2="260" y2="190" stroke="{accent}" stroke-width="0.3" opacity="0.08"/>',
    "literary_fiction": '<line x1="40" y1="60" x2="280" y2="60" stroke="{accent}" stroke-width="0.5" opacity="0.12"/><line x1="60" y1="340" x2="260" y2="340" stroke="{accent}" stroke-width="0.5" opacity="0.12"/><rect x="130" y="140" width="60" height="80" rx="2" fill="none" stroke="{accent}" stroke-width="0.5" opacity="0.08"/>',
    "thriller": '<line x1="0" y1="0" x2="320" y2="480" stroke="{accent}" stroke-width="0.5" opacity="0.06"/><line x1="320" y1="0" x2="0" y2="480" stroke="{accent}" stroke-width="0.5" opacity="0.06"/><rect x="20" y="20" width="280" height="440" rx="0" fill="none" stroke="{accent}" stroke-width="0.3" opacity="0.08"/>',
    "romance": '<circle cx="160" cy="360" r="100" fill="{accent}" opacity="0.04"/><path d="M160,100 C160,70 200,70 200,100 C200,130 160,160 160,160 C160,160 120,130 120,100 C120,70 160,70 160,100Z" fill="{accent}" opacity="0.06"/>',
    "middle_grade": '<circle cx="80" cy="80" r="30" fill="{accent}" opacity="0.06"/><circle cx="240" cy="400" r="25" fill="{accent}" opacity="0.06"/><path d="M140,60 L160,30 L180,60Z" fill="{accent}" opacity="0.05"/><rect x="60" y="380" width="200" height="3" rx="1.5" fill="{accent}" opacity="0.08"/>',
    "cozy_fantasy": '<circle cx="160" cy="240" r="80" fill="{accent}" opacity="0.04"/><path d="M100,200 Q130,170 160,200 Q190,170 220,200" fill="none" stroke="{accent}" stroke-width="0.5" opacity="0.1"/><circle cx="80" cy="60" r="4" fill="{accent}" opacity="0.15"/><circle cx="250" cy="90" r="3" fill="{accent}" opacity="0.12"/><circle cx="100" cy="400" r="3" fill="{accent}" opacity="0.1"/>',
    "horror": '<line x1="40" y1="0" x2="40" y2="480" stroke="{accent}" stroke-width="0.3" opacity="0.05"/><line x1="280" y1="0" x2="280" y2="480" stroke="{accent}" stroke-width="0.3" opacity="0.05"/><circle cx="160" cy="240" r="100" fill="none" stroke="{accent}" stroke-width="0.3" opacity="0.06"/>',
}

DEFAULT_MOTIF = '<rect x="40" y="60" width="240" height="1" fill="{accent}" opacity="0.1"/><rect x="40" y="420" width="240" height="1" fill="{accent}" opacity="0.1"/>'


def word_wrap_svg(text_str: str, max_chars: int = 18) -> list[str]:
    """Break title into lines for SVG text rendering."""
    words = text_str.split()
    lines = []
    current = ""
    for word in words:
        test = f"{current} {word}".strip()
        if len(test) <= max_chars:
            current = test
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines[:4]  # max 4 lines


def generate_cover_svg(title: str, author: str, genre: str, book_id: int) -> str:
    """Generate a unique SVG book cover."""
    palette = GENRE_PALETTES.get(genre, DEFAULT_PALETTE)
    bg_top, bg_bottom, accent, text_color = palette

    motif_template = GENRE_MOTIFS.get(genre, DEFAULT_MOTIF)
    motif = motif_template.replace("{accent}", accent)

    # Use book_id for deterministic variation
    seed = hashlib.md5(f"{book_id}-{title}".encode()).hexdigest()
    rotation = int(seed[:2], 16) % 20 - 10  # -10 to 10 degrees
    offset_x = int(seed[2:4], 16) % 40 - 20
    offset_y = int(seed[4:6], 16) % 40 - 20

    # Title lines
    safe_title = html.escape(title)
    title_lines = word_wrap_svg(title, max_chars=20)
    safe_author = html.escape(author)

    # Calculate title positioning
    line_height = 34
    title_block_height = len(title_lines) * line_height
    title_start_y = 180 - (title_block_height / 2) + 20

    title_svg = ""
    for i, line in enumerate(title_lines):
        y = title_start_y + (i * line_height)
        escaped_line = html.escape(line)
        title_svg += f'<text x="160" y="{y}" text-anchor="middle" fill="{text_color}" font-family="Georgia, serif" font-size="26" font-weight="bold" letter-spacing="0.5">{escaped_line}</text>'

    # Author positioned below title
    author_y = title_start_y + title_block_height + 24

    # Genre label
    genre_label = genre.replace("_", " ").title()
    safe_genre = html.escape(genre_label)

    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 480" width="320" height="480">
  <defs>
    <linearGradient id="bg{book_id}" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0%" stop-color="{bg_top}"/>
      <stop offset="100%" stop-color="{bg_bottom}"/>
    </linearGradient>
    <filter id="s{book_id}"><feDropShadow dx="0" dy="1" stdDeviation="2" flood-opacity="0.3"/></filter>
  </defs>
  <rect width="320" height="480" fill="url(#bg{book_id})" rx="4"/>
  <g transform="translate({offset_x},{offset_y}) rotate({rotation},160,240)">{motif}</g>
  <rect x="30" y="30" width="260" height="420" rx="2" fill="none" stroke="{accent}" stroke-width="0.5" opacity="0.12"/>
  <rect x="36" y="36" width="248" height="408" rx="1" fill="none" stroke="{accent}" stroke-width="0.3" opacity="0.08"/>
  <rect x="60" y="{int(title_start_y - 20)}" width="200" height="2" rx="1" fill="{accent}" opacity="0.2"/>
  {title_svg}
  <text x="160" y="{int(author_y)}" text-anchor="middle" fill="{accent}" font-family="Georgia, serif" font-size="15" font-style="italic" letter-spacing="1">{safe_author}</text>
  <rect x="60" y="{int(author_y + 16)}" width="200" height="1" rx="0.5" fill="{accent}" opacity="0.15"/>
  <text x="160" y="440" text-anchor="middle" fill="{text_color}" font-family="Arial, sans-serif" font-size="9" letter-spacing="2" opacity="0.4">{safe_genre}</text>
  <rect x="4" y="0" width="6" height="480" rx="0" fill="{accent}" opacity="0.08"/>
</svg>'''

    return svg


def svg_to_data_uri(svg: str) -> str:
    """Convert SVG string to data URI."""
    return "data:image/svg+xml," + quote(svg, safe='')


async def main():
    async with AsyncSessionLocal() as session:
        result = await session.execute(text(
            "SELECT ie.id, ie.title, ie.genre, ia.pen_name "
            "FROM indie_ebooks ie JOIN indie_authors ia ON ie.author_id = ia.id "
            "ORDER BY ie.id"
        ))
        books = result.fetchall()

        print(f"Generating covers for {len(books)} indie ebooks...\n")

        for book_id, title, genre, author in books:
            svg = generate_cover_svg(title, author, genre, book_id)
            data_uri = svg_to_data_uri(svg)

            await session.execute(
                text("UPDATE indie_ebooks SET cover_url = :url WHERE id = :id"),
                {"url": data_uri, "id": book_id}
            )
            print(f"  [{book_id:2d}] {title:<40s} ({genre})")

        await session.commit()
        print(f"\nDone! Updated {len(books)} covers.")

        # Verify
        result = await session.execute(text(
            "SELECT COUNT(*) FROM indie_ebooks WHERE cover_url IS NOT NULL"
        ))
        count = result.scalar()
        print(f"Verified: {count} ebooks now have covers.")


if __name__ == "__main__":
    asyncio.run(main())
