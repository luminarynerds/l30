#!/usr/bin/env python3
"""
Seed sample ebook files for indie ebooks.

Creates actual PDF files for existing indie ebooks to enable full lending flow testing.
Each PDF contains sample content matching the book's title, description, and author.
"""
import asyncio
import hashlib
import secrets
import sys
from datetime import datetime, timezone
from io import BytesIO
from pathlib import Path

# Add the parent directory to the path so we can import app modules
sys.path.insert(0, str(Path(__file__).parent.parent))

from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer

from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.core.database import AsyncSessionLocal
from app.core.config import get_settings
from app.models.indie_author import IndieAuthor, IndieEbook, EbookFormat

settings = get_settings()


# Upload directory (matches indie_ebook_service.py)
UPLOAD_DIR = Path("/app/uploads/indie_ebooks")


def generate_sample_content(title: str, author_name: str, description: str, genre: str) -> str:
    """Generate sample book content based on metadata."""

    # Genre-specific sample text
    genre_samples = {
        "Mystery": """
            The fog rolled in thick that evening, obscuring the old lighthouse at the edge of town.
            Detective Walsh pulled his coat tighter and stepped onto the creaking dock. Something
            wasn't right about this case-he could feel it in his bones.

            "You shouldn't be here," a voice called from the shadows.

            Walsh didn't flinch. After thirty years on the force, he'd learned that the shadows
            always had something to say. The question was whether you were ready to listen.
        """,
        "Science Fiction": """
            The colony ship Perseverance had been traveling for three hundred years when the
            first anomaly appeared on the long-range sensors. Captain Chen studied the readout,
            her brow furrowed with concern.

            "That's not a natural formation," Lieutenant Park said quietly.

            "No," Chen agreed. "It's not."

            The structure ahead defied everything they knew about physics. Somehow, impossibly,
            it was older than the universe itself.
        """,
        "Romance": """
            The coffee shop was quiet this time of morning, just the way Emma liked it. She
            was reviewing the quarterly reports when the bell above the door chimed.

            She looked up-and forgot how to breathe.

            Jake Morrison stood in the doorway, ten years older but with the same crooked
            smile that had broken her heart back in high school. Of all the coffee shops
            in all the world, he had to walk into hers.
        """,
        "Poetry": """
            Morning breaks across the fields,
            Golden light on stalks of wheat,
            The farmer's hands, weathered and worn,
            Know secrets the soil keeps.

            Season turns to season,
            Year folds into year,
            The harvest moon rises faithful,
            As it has for centuries here.
        """,
        "Non-Fiction": """
            History is not simply a record of events-it is the story of people. Their hopes,
            their struggles, their triumphs and failures. To understand where we are, we must
            first understand where we've been.

            This collection of stories spans five decades of community life, capturing voices
            that might otherwise be lost to time. Each interview represents countless hours of
            conversation, laughter, and sometimes tears.
        """,
        "Biography": """
            Looking back on fifty years of working the land, I sometimes wonder what my
            younger self would think of the man I've become. Would he recognize the weathered
            hands, the patient eyes, the quiet satisfaction of a life well-lived?

            This memoir is not meant to be a grand tale. It's simply the story of one farmer,
            one family, and the piece of earth we've called home for three generations.
        """,
        "Local History": f"""
            The town of {settings.library_city} was founded in 1847 by a group of settlers who
            saw potential in the verdant valley nestled between two ridges. What began as
            a handful of log cabins has grown into the thriving community we know today.

            But progress has not erased our roots. Walk down Main Street and you'll find
            buildings that have stood for over a century, their walls holding stories that
            deserve to be told.
        """,
    }

    # Get genre-appropriate content or use a default
    sample_text = genre_samples.get(genre, genre_samples.get("Non-Fiction"))

    # Build full content
    content = f"""
    {title}
    by {author_name}

    ---

    {description}

    ---

    SAMPLE CONTENT

    {sample_text}

    ---

    [This is a sample ebook file generated for testing the {settings.library_full_name}
    indie author lending system. In a production environment, this would contain the
    author's complete manuscript.]

    ---

    About the Author:

    {author_name} is a local author participating in the {settings.library_full_name}'s
    Indie Author Program. This program supports independent authors by providing a
    platform for their work to reach library patrons.

    ---

    Copyright Notice:

    This work is protected under applicable copyright laws. It is made available through
    the {settings.library_full_name}'s controlled digital lending program, which allows
    patrons to borrow digital copies for personal use.

    Thank you for supporting independent authors!

    ---

    Generated: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S UTC')}
    """

    return content


def create_pdf(title: str, author_name: str, description: str, genre: str) -> bytes:
    """Create a PDF file with sample book content."""
    buffer = BytesIO()

    # Create the PDF document
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=72,
        leftMargin=72,
        topMargin=72,
        bottomMargin=72
    )

    # Get styles
    styles = getSampleStyleSheet()

    # Custom styles
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=24,
        spaceAfter=12,
        alignment=1  # Center
    )

    author_style = ParagraphStyle(
        'AuthorStyle',
        parent=styles['Normal'],
        fontSize=14,
        spaceAfter=24,
        alignment=1  # Center
    )

    body_style = ParagraphStyle(
        'BodyStyle',
        parent=styles['Normal'],
        fontSize=11,
        spaceAfter=12,
        leading=16
    )

    # Build content
    story = []

    # Title page
    story.append(Spacer(1, 2 * inch))
    story.append(Paragraph(title, title_style))
    story.append(Spacer(1, 0.5 * inch))
    story.append(Paragraph(f"by {author_name}", author_style))
    story.append(Spacer(1, 1 * inch))
    story.append(Paragraph(description, body_style))

    # Page break and sample content
    story.append(Spacer(1, 2 * inch))

    # Generate and add sample content
    content = generate_sample_content(title, author_name, description, genre)

    # Split content into paragraphs and add them
    for para in content.strip().split('\n\n'):
        para = para.strip()
        if para:
            if para.startswith('---'):
                story.append(Spacer(1, 0.3 * inch))
                story.append(Paragraph("* * *", body_style))
                story.append(Spacer(1, 0.3 * inch))
            else:
                story.append(Paragraph(para.replace('\n', '<br/>'), body_style))
                story.append(Spacer(1, 0.2 * inch))

    # Build PDF
    doc.build(story)

    return buffer.getvalue()


def compute_file_hash(content: bytes) -> str:
    """Compute SHA-256 hash of file content."""
    return hashlib.sha256(content).hexdigest()


async def seed_ebook_files():
    """Create PDF files for all indie ebooks and update database records."""

    # Ensure upload directory exists
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

    async with AsyncSessionLocal() as session:
        try:
            # Fetch all indie ebooks with their authors
            result = await session.execute(
                select(IndieEbook)
                .options(selectinload(IndieEbook.author))
                .order_by(IndieEbook.id)
            )
            ebooks = result.scalars().all()

            if not ebooks:
                print("No indie ebooks found in database.")
                print("Run seed_indie_content.py first to create sample ebooks.")
                return

            print(f"Found {len(ebooks)} indie ebooks to process...")
            print()

            created_count = 0
            skipped_count = 0

            for ebook in ebooks:
                # Skip if already has a file
                if ebook.file_path and Path(ebook.file_path).exists():
                    print(f"  Skipped '{ebook.title}' - file already exists")
                    skipped_count += 1
                    continue

                # Get author name
                author_name = ebook.author.pen_name if ebook.author else "Unknown Author"

                # Create author directory
                author_dir = UPLOAD_DIR / str(ebook.author_id)
                author_dir.mkdir(parents=True, exist_ok=True)

                # Generate PDF content
                pdf_content = create_pdf(
                    title=ebook.title,
                    author_name=author_name,
                    description=ebook.description or "No description available.",
                    genre=ebook.genre or "Non-Fiction"
                )

                # Compute hash
                file_hash = compute_file_hash(pdf_content)

                # Generate unique filename
                unique_name = f"{ebook.id}_{secrets.token_hex(8)}.pdf"
                file_path = author_dir / unique_name

                # Write file
                file_path.write_bytes(pdf_content)

                # Update ebook record
                ebook.file_path = str(file_path)
                ebook.file_format = EbookFormat.PDF
                ebook.file_size_bytes = len(pdf_content)
                ebook.file_hash = file_hash
                ebook.original_filename = f"{ebook.title.replace(' ', '_')}.pdf"

                # Estimate word/page count (simple approximation)
                ebook.word_count = len(pdf_content) // 6  # Rough estimate
                ebook.page_count_estimate = max(1, ebook.word_count // 250)

                created_count += 1
                print(f"  Created '{ebook.title}'")
                print(f"    -> {file_path}")
                print(f"    -> {len(pdf_content):,} bytes, hash: {file_hash[:16]}...")
                print()

            # Commit changes
            await session.commit()

            print("=" * 60)
            print(f"Created {created_count} ebook files")
            print(f"Skipped {skipped_count} (already had files)")
            print("=" * 60)
            print()

            # Verification
            print("Verification - Sample ebooks with files:")
            print("-" * 60)

            verify_result = await session.execute(
                select(IndieEbook)
                .options(selectinload(IndieEbook.author))
                .where(IndieEbook.file_path.isnot(None))
                .order_by(IndieEbook.id)
                .limit(3)
            )
            verify_ebooks = verify_result.scalars().all()

            for ebook in verify_ebooks:
                print(f"\nTitle: {ebook.title}")
                print(f"Author: {ebook.author.pen_name if ebook.author else 'Unknown'}")
                print(f"Format: {ebook.file_format}")
                print(f"Size: {ebook.file_size_bytes:,} bytes")
                print(f"Path: {ebook.file_path}")
                print(f"File exists: {Path(ebook.file_path).exists() if ebook.file_path else False}")

            print("\n" + "=" * 60)
            print("Ebook files seeded successfully!")
            print("You can now test the full lending flow:")
            print("  1. Borrow an ebook via POST /api/v1/indie/borrow")
            print("  2. Download via GET /api/v1/indie/download/{access_token}")
            print("=" * 60)

        except Exception as e:
            await session.rollback()
            print(f"Error: {e}")
            import traceback
            traceback.print_exc()
            raise


if __name__ == "__main__":
    asyncio.run(seed_ebook_files())
