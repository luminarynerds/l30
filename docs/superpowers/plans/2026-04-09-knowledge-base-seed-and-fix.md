# Knowledge Base Seed & Schema Fix

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Populate the patron-facing Knowledge Base (`/help`) with FAQs, guides, policies, how-tos, and read-alikes, and fix the backend/frontend schema mismatch so content actually renders.

**Architecture:** The `knowledge_entries` table is nearly empty (1 row, wrong category). The frontend expects `entry_type` and `summary` fields the backend doesn't return, and sends Title Case category names (`"Account & Membership"`) the backend doesn't understand. We add two columns via migration, update the API endpoint to support the frontend's filter params, then seed ~50 entries + FAQ patterns + fix orphaned seasonal_faqs.

**Tech Stack:** Python/FastAPI/SQLAlchemy (backend), Alembic (migrations), PostgreSQL 16 (database)

---

## File Map

| Action | File | Responsibility |
|--------|------|---------------|
| Modify | `backend/app/models/knowledge_base.py:32-88` | Add `entry_type` + `summary` columns to `KnowledgeEntry` |
| Create | `backend/alembic/versions/20260409_add_knowledge_entry_type_summary.py` | Migration: add columns, backfill existing row |
| Modify | `backend/app/api/v1/knowledge_base.py:25-42` | Add `entry_type`/`summary` to response schema |
| Modify | `backend/app/api/v1/knowledge_base.py:60-92` | Add `entry_type`/`summary` to create/update schemas |
| Modify | `backend/app/api/v1/knowledge_base.py:99-154` | Add `entry_type`, `page`, `per_page`, `q` params to search endpoint |
| Modify | `backend/app/api/v1/knowledge_base.py:196-222` | Add `category` filter to FAQs endpoint (topic filter, keep `entry_type=="faq"` filter) |
| Create | `backend/app/seeds/seed_knowledge_base_public.py` | Seed FAQs, guides, policies, how-tos, read-alikes |
| Modify | `backend/app/seeds/seeder.py` | Register the new seed |

## Key Decisions

### Category vs Entry Type (the enum uppercase issue)

The `category` column currently stores lowercase snake_case entry types (`"faq"`, `"read_alike"`). The frontend sends Title Case topic strings (`"Account & Membership"`). These are two different concepts conflated into one column.

**Fix:** Add a new `entry_type` column for content type. Repurpose `category` for topic.

| Column | Purpose | Values | Case |
|--------|---------|--------|------|
| `entry_type` (NEW) | Content type | `faq`, `guide`, `policy`, `how-to`, `read-alike` | **lowercase** (matches frontend `ENTRY_TYPES`) |
| `category` (EXISTING) | Topic category | `Account & Membership`, `Borrowing & Returns`, etc. | **Title Case** (matches frontend `CATEGORIES`) |

The backend FAQs endpoint changes from `WHERE category = 'faq'` to `WHERE entry_type = 'faq'`.
The backend read-alikes endpoint changes from `WHERE category = 'read_alike'` to `WHERE entry_type = 'read-alike'`.

All seeded data uses these exact lowercase/Title Case values. No Python enums — just string columns with consistent casing.

### Existing Data

- Row ID 1 (`patron_chat`): Set `entry_type = 'faq'`, `category = 'Technology Help'` — it's a chatbot greeting, harmless.
- `seasonal_faqs`: All 8 rows point to entry ID 1 — will be deleted and re-seeded pointing to real FAQ entries.
- `faq_chatbot_conversations`: 18 rows, all have NULL `matched_faq_id` — no FK breakage.
- `faq_analytics`: 18 rows, standalone data — no changes needed.
- `faq_patterns`: 0 rows — will be seeded.

---

### Task 1: Migration — Add `entry_type` and `summary` columns

**Files:**
- Create: `backend/alembic/versions/20260409_add_knowledge_entry_type_summary.py`
- Modify: `backend/app/models/knowledge_base.py:44-88`

- [ ] **Step 1: Add columns to SQLAlchemy model**

In `backend/app/models/knowledge_base.py`, after line 49 (`content = Column(Text, nullable=False)`), add:

```python
    # Content classification
    entry_type = Column(String(30), nullable=True, index=True)  # faq, guide, policy, how-to, read-alike
    summary = Column(String(500), nullable=True)  # Short preview for card display
```

- [ ] **Step 2: Create the Alembic migration**

Create `backend/alembic/versions/20260409_add_knowledge_entry_type_summary.py`:

```python
"""add entry_type and summary to knowledge_entries

Revision ID: e5g7h9i1j3k5
Revises: d4f6a8b0c2e4
Create Date: 2026-04-09 18:00:00.000000+00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "e5g7h9i1j3k5"
down_revision: Union[str, None] = "d4f6a8b0c2e4"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("knowledge_entries", sa.Column("entry_type", sa.String(30), nullable=True))
    op.add_column("knowledge_entries", sa.Column("summary", sa.String(500), nullable=True))
    op.create_index("idx_knowledge_entry_type", "knowledge_entries", ["entry_type"])

    # Backfill existing row (ID 1, category='patron_chat')
    op.execute("""
        UPDATE knowledge_entries
        SET entry_type = 'faq', category = 'Technology Help'
        WHERE id = 1 AND category = 'patron_chat'
    """)


def downgrade() -> None:
    op.drop_index("idx_knowledge_entry_type", table_name="knowledge_entries")
    op.drop_column("knowledge_entries", "summary")
    op.drop_column("knowledge_entries", "entry_type")
```

- [ ] **Step 3: Run migration inside Docker**

```bash
docker exec l30-backend alembic upgrade head
```

Expected: `INFO  [alembic.runtime.migration] Running upgrade d4f6a8b0c2e4 -> e5g7h9i1j3k5, add entry_type and summary to knowledge_entries`

- [ ] **Step 4: Verify columns exist**

```bash
docker exec l30-database psql -U l30 -d l30_library -c "SELECT id, category, entry_type, summary FROM knowledge_entries;"
```

Expected: Row 1 shows `category='Technology Help'`, `entry_type='faq'`, `summary=NULL`.

- [ ] **Step 5: Commit**

```bash
git add backend/app/models/knowledge_base.py backend/alembic/versions/20260409_add_knowledge_entry_type_summary.py
git commit -m "feat: add entry_type and summary columns to knowledge_entries"
```

---

### Task 2: Update API schemas and endpoints

**Files:**
- Modify: `backend/app/api/v1/knowledge_base.py:25-42` (response schema)
- Modify: `backend/app/api/v1/knowledge_base.py:60-92` (create/update schemas)
- Modify: `backend/app/api/v1/knowledge_base.py:99-154` (search endpoint)
- Modify: `backend/app/api/v1/knowledge_base.py:196-222` (FAQs endpoint)
- Modify: `backend/app/api/v1/knowledge_base.py:157-193` (read-alikes endpoint)

- [ ] **Step 1: Add fields to KnowledgeEntryResponse**

In `backend/app/api/v1/knowledge_base.py`, update `KnowledgeEntryResponse` (line 25-42):

```python
class KnowledgeEntryResponse(BaseModel):
    """Public view of a knowledge entry"""

    id: int
    category: str
    entry_type: Optional[str] = None
    title: str
    summary: Optional[str] = None
    content: str
    tags: Optional[str] = None
    is_featured: bool
    view_count: int
    helpful_count: int
    added_by_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
```

- [ ] **Step 2: Add fields to create/update schemas**

Update `KnowledgeEntryCreate` (line 60):

```python
class KnowledgeEntryCreate(BaseModel):
    """Create a knowledge base entry"""

    category: str = Field(..., min_length=1, max_length=50)
    entry_type: Optional[str] = Field(default=None, max_length=30)
    title: str = Field(..., min_length=1, max_length=200)
    summary: Optional[str] = Field(default=None, max_length=500)
    content: str = Field(..., min_length=1)
    tags: Optional[str] = Field(default=None, max_length=500)
    is_featured: bool = False

    # For read-alikes
    if_you_liked: Optional[str] = Field(default=None, max_length=200)
    if_you_liked_author: Optional[str] = Field(default=None, max_length=200)
    then_try: Optional[str] = Field(default=None, max_length=200)
    then_try_author: Optional[str] = Field(default=None, max_length=200)
    reason: Optional[str] = None
```

Update `KnowledgeEntryUpdate` (line 77):

```python
class KnowledgeEntryUpdate(BaseModel):
    """Update a knowledge base entry"""

    category: Optional[str] = Field(default=None, min_length=1, max_length=50)
    entry_type: Optional[str] = Field(default=None, max_length=30)
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    summary: Optional[str] = Field(default=None, max_length=500)
    content: Optional[str] = Field(default=None, min_length=1)
    tags: Optional[str] = Field(default=None, max_length=500)
    is_featured: Optional[bool] = None

    # For read-alikes
    if_you_liked: Optional[str] = Field(default=None, max_length=200)
    if_you_liked_author: Optional[str] = Field(default=None, max_length=200)
    then_try: Optional[str] = Field(default=None, max_length=200)
    then_try_author: Optional[str] = Field(default=None, max_length=200)
    reason: Optional[str] = None
```

- [ ] **Step 3: Update search endpoint to support `entry_type`, `q`, `page`, `per_page`**

Replace the `search_knowledge_base` function (line 99-154):

```python
@router.get("", response_model=List[KnowledgeEntryResponse])
async def search_knowledge_base(
    category: Optional[str] = Query(
        default=None,
        description="Filter by topic category (Account & Membership, Borrowing & Returns, etc.)",
    ),
    entry_type: Optional[str] = Query(
        default=None,
        description="Filter by entry type (faq, guide, policy, how-to, read-alike)",
    ),
    search: Optional[str] = Query(
        default=None,
        min_length=1,
        max_length=100,
        description="Search in title and content",
    ),
    q: Optional[str] = Query(
        default=None,
        min_length=1,
        max_length=100,
        description="Alias for search",
    ),
    featured_only: bool = Query(
        default=False, description="Only return featured entries"
    ),
    page: int = Query(default=1, ge=1),
    per_page: int = Query(default=50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
) -> List[KnowledgeEntryResponse]:
    """Search the knowledge base."""
    search_term = q or search
    query = select(KnowledgeEntry)

    if category:
        query = query.where(KnowledgeEntry.category == category)

    if entry_type:
        query = query.where(KnowledgeEntry.entry_type == entry_type)

    if search_term:
        search_pattern = f"%{search_term}%"
        query = query.where(
            or_(
                KnowledgeEntry.title.ilike(search_pattern),
                KnowledgeEntry.content.ilike(search_pattern),
                KnowledgeEntry.tags.ilike(search_pattern),
            )
        )

    if featured_only:
        query = query.where(KnowledgeEntry.is_featured == True)

    query = query.order_by(
        KnowledgeEntry.is_featured.desc(),
        KnowledgeEntry.helpful_count.desc(),
        KnowledgeEntry.created_at.desc(),
    ).offset((page - 1) * per_page).limit(per_page)

    result = await db.execute(query)
    return result.scalars().all()
```

- [ ] **Step 4: Update FAQs endpoint to filter by `entry_type` and support `category`**

Replace the `get_faqs` function (line 196-222):

```python
@router.get("/faqs", response_model=List[KnowledgeEntryResponse])
async def get_faqs(
    category: Optional[str] = Query(default=None, description="Filter by topic category"),
    search: Optional[str] = Query(default=None, min_length=1, max_length=100),
    db: AsyncSession = Depends(get_db),
) -> List[KnowledgeEntryResponse]:
    """Get frequently asked questions."""
    query = select(KnowledgeEntry).where(KnowledgeEntry.entry_type == "faq")

    if category:
        query = query.where(KnowledgeEntry.category == category)

    if search:
        search_pattern = f"%{search}%"
        query = query.where(
            or_(
                KnowledgeEntry.title.ilike(search_pattern),
                KnowledgeEntry.content.ilike(search_pattern),
            )
        )

    query = query.order_by(
        KnowledgeEntry.is_featured.desc(), KnowledgeEntry.view_count.desc()
    )

    result = await db.execute(query)
    return result.scalars().all()
```

- [ ] **Step 5: Update read-alikes endpoint to filter by `entry_type`**

In `get_read_alikes` (line 174), change:

```python
# OLD:
query = select(KnowledgeEntry).where(KnowledgeEntry.category == "read_alike")
# NEW:
query = select(KnowledgeEntry).where(KnowledgeEntry.entry_type == "read-alike")
```

- [ ] **Step 6: Verify the backend starts**

```bash
docker exec l30-backend python -c "from app.api.v1.knowledge_base import router; print('OK')"
```

Or restart the backend and hit the health check:

```bash
curl -s http://localhost:8081/api/v1/knowledge | python3 -m json.tool
```

Expected: Returns array (probably just the 1 existing entry, now with `entry_type` and `summary` fields).

- [ ] **Step 7: Commit**

```bash
git add backend/app/api/v1/knowledge_base.py
git commit -m "feat: add entry_type/summary to knowledge base API, support pagination and category filter"
```

---

### Task 3: Seed public knowledge base entries

**Files:**
- Create: `backend/app/seeds/seed_knowledge_base_public.py`
- Modify: `backend/app/seeds/seeder.py`

This is the bulk of the work. Seed ~50 entries across all categories and entry types.

**CRITICAL casing rules:**
- `entry_type` values: `"faq"`, `"guide"`, `"policy"`, `"how-to"`, `"read-alike"` (all **lowercase**)
- `category` values: `"Account & Membership"`, `"Borrowing & Returns"`, `"Digital Resources"`, `"Events & Programs"`, `"Services"`, `"Policies"`, `"Technology Help"`, `"Reading Programs"`, `"AI Tools"`, `"Learning & Courses"`, `"Indie Catalog"` (all **Title Case**, matching frontend `CATEGORIES` array exactly)

- [ ] **Step 1: Create seed file**

Create `backend/app/seeds/seed_knowledge_base_public.py`:

```python
"""
Seed data for patron-facing Knowledge Base.

Populates knowledge_entries with FAQs, guides, policies, how-tos, and read-alikes.
Also seeds faq_patterns and fixes orphaned seasonal_faqs.
"""

import logging
from sqlalchemy import select, delete
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.knowledge_base import (
    KnowledgeEntry,
    FAQPattern,
    SeasonalFAQ,
)

logger = logging.getLogger(__name__)


# ============================================================================
# FAQ Entries (entry_type = "faq")
# ============================================================================

FAQS = [
    # --- Account & Membership ---
    {
        "entry_type": "faq",
        "category": "Account & Membership",
        "title": "How do I get a library card?",
        "summary": "Sign up for a free library card online or in person.",
        "content": "You can sign up for a free library card online through our website or visit any branch in person. You'll need a valid photo ID and proof of address (utility bill, lease, or bank statement). Cards are available to all residents of the service area. Minors need a parent or guardian present with their own ID.",
        "tags": "library card,sign up,registration,new member",
        "is_featured": True,
    },
    {
        "entry_type": "faq",
        "category": "Account & Membership",
        "title": "How do I reset my password?",
        "summary": "Reset your account password online or at the front desk.",
        "content": "Click 'Forgot Password' on the login page and enter the email address associated with your account. You'll receive a reset link within a few minutes. If you don't have an email on file, visit any branch with your library card and photo ID, and staff can reset it for you.",
        "tags": "password,reset,login,account access",
        "is_featured": False,
    },
    {
        "entry_type": "faq",
        "category": "Account & Membership",
        "title": "Can I use my card at other libraries?",
        "summary": "Your L30 card works at partner libraries through reciprocal borrowing.",
        "content": "Yes! L30 participates in reciprocal borrowing agreements with neighboring library systems. Present your L30 card at participating libraries to check out materials. Some restrictions may apply — contact the partner library for their specific policies. Interlibrary loan (ILL) is also available for items not in our collection.",
        "tags": "reciprocal borrowing,other libraries,ILL,interlibrary loan",
        "is_featured": False,
    },

    # --- Borrowing & Returns ---
    {
        "entry_type": "faq",
        "category": "Borrowing & Returns",
        "title": "How many items can I check out?",
        "summary": "Standard accounts can check out up to 50 items at a time.",
        "content": "Standard adult cardholders can check out up to 50 items at a time, including up to 10 DVDs and 5 hotspot devices. Children's cards allow up to 25 items. Educators with a Teacher Card can check out up to 100 items for classroom use.",
        "tags": "checkout limits,borrowing,how many,maximum",
        "is_featured": True,
    },
    {
        "entry_type": "faq",
        "category": "Borrowing & Returns",
        "title": "How do I renew my books?",
        "summary": "Renew online, by phone, or in person up to 3 times.",
        "content": "You can renew items up to 3 times as long as no one else has placed a hold. Renew online through your account, call us at (555) 123-4567, or visit any branch. Items are automatically renewed once before the due date if eligible. Digital items (ebooks, audiobooks) return automatically — no renewal needed.",
        "tags": "renew,renewal,extend,due date",
        "is_featured": True,
    },
    {
        "entry_type": "faq",
        "category": "Borrowing & Returns",
        "title": "What happens if I return items late?",
        "summary": "L30 is fine-free! No late fees on any materials.",
        "content": "Good news — L30 is a fine-free library! We don't charge late fees on overdue items. However, items that are more than 30 days overdue will be marked as lost and a replacement fee will be applied to your account. Return the item and the fee is automatically removed. We send email and text reminders before items are due.",
        "tags": "late fees,fines,overdue,fine-free",
        "is_featured": True,
    },
    {
        "entry_type": "faq",
        "category": "Borrowing & Returns",
        "title": "Where are the book drops?",
        "summary": "Return items at any branch book drop, open 24/7.",
        "content": "Every L30 branch has an outdoor book drop that's accessible 24/7. You can return items to any branch — they don't need to go back to the branch where you checked them out. Please don't put fragile items (DVDs, CDs, hotspots) in the book drop; return those at the front desk to avoid damage.",
        "tags": "book drop,return,after hours,drop off",
        "is_featured": False,
    },

    # --- Digital Resources ---
    {
        "entry_type": "faq",
        "category": "Digital Resources",
        "title": "How do I download ebooks?",
        "summary": "Borrow ebooks through our catalog or the Libby app.",
        "content": "Browse ebooks in our catalog and click 'Borrow' to check them out. You can read in-browser or download using the Libby app (iOS and Android). Ebooks loan for 14 or 21 days and return automatically — no late fees! Place a hold if a title is unavailable and you'll be notified when it's ready.",
        "tags": "ebooks,download,Libby,digital borrowing",
        "is_featured": True,
    },
    {
        "entry_type": "faq",
        "category": "Digital Resources",
        "title": "What databases does the library offer?",
        "summary": "Access research databases for free with your library card.",
        "content": "L30 provides free access to dozens of databases including newspaper archives, academic journals, genealogy records, consumer reports, and language learning platforms. Access them from the library or remotely by logging in with your library card number. Popular databases include Ancestry Library, Mango Languages, and Consumer Reports.",
        "tags": "databases,research,academic,Ancestry,Mango",
        "is_featured": False,
    },

    # --- Events & Programs ---
    {
        "entry_type": "faq",
        "category": "Events & Programs",
        "title": "Do I need to register for events?",
        "summary": "Some events require registration, others are drop-in.",
        "content": "Each event listing on our website indicates whether registration is required. Most storytimes, book clubs, and drop-in programs are first-come, first-served. Workshops, classes, and special events usually require registration to ensure enough materials and space. Register online through the event page or call your branch.",
        "tags": "events,registration,sign up,programs",
        "is_featured": False,
    },
    {
        "entry_type": "faq",
        "category": "Events & Programs",
        "title": "What is Summer Reading?",
        "summary": "Our annual reading program with prizes for all ages, June through August.",
        "content": "Summer Reading is our biggest annual program, running June through August. Readers of all ages track their reading and earn prizes, badges, and raffle entries. Sign up online or at any branch when the program launches. Past prizes include book bundles, gift cards, and tote bags. Watch our events page for the theme announcement each spring!",
        "tags": "summer reading,reading program,prizes,annual",
        "is_featured": False,
    },

    # --- Services ---
    {
        "entry_type": "faq",
        "category": "Services",
        "title": "Can I print from my phone?",
        "summary": "Yes! Use our mobile printing service from any device.",
        "content": "Send print jobs from your phone, tablet, or laptop to any branch printer. Email your document to print@l30.org or use the PrinterOn app. Pick up your prints at the release station using the code from your confirmation email. Black and white prints are $0.10/page, color prints are $0.25/page.",
        "tags": "printing,mobile print,PrinterOn,wireless",
        "is_featured": True,
    },
    {
        "entry_type": "faq",
        "category": "Services",
        "title": "Do you have meeting rooms?",
        "summary": "Reserve meeting rooms and study rooms for free.",
        "content": "L30 has meeting rooms and study rooms available at all branches. Study rooms seat 1-4 people and can be reserved for up to 2 hours. Meeting rooms seat 8-30 people and are available for community groups, nonprofits, and library programs. Reserve online through the Rooms page. A valid library card is required.",
        "tags": "meeting rooms,study rooms,reserve,book a room",
        "is_featured": False,
    },
    {
        "entry_type": "faq",
        "category": "Services",
        "title": "Do you offer notary services?",
        "summary": "Free notary service available by appointment at select branches.",
        "content": "L30 offers free notary public services at select branches by appointment. Call ahead to schedule with a notary-certified staff member. Bring valid government-issued photo ID and any documents that need notarization. We cannot notarize documents where a signer is not physically present.",
        "tags": "notary,notarization,legal,documents",
        "is_featured": False,
    },

    # --- Policies ---
    {
        "entry_type": "faq",
        "category": "Policies",
        "title": "Is there free WiFi?",
        "summary": "Free WiFi is available at all branches, no password needed.",
        "content": "All L30 branches offer free, unrestricted WiFi. Connect to the 'L30-Public' network — no password required. The network is filtered on children's devices only. WiFi is available during and after hours in the parking lot. For faster speeds, use our in-branch computers or plug into the ethernet ports at study carrels.",
        "tags": "WiFi,internet,wireless,network",
        "is_featured": True,
    },
    {
        "entry_type": "faq",
        "category": "Policies",
        "title": "What is the library's code of conduct?",
        "summary": "Our spaces are for everyone — here are the community guidelines.",
        "content": "L30 is a welcoming space for all community members. We ask that everyone: respect other patrons' right to a quiet environment, supervise children under 10, refrain from disruptive behavior, and keep food and drinks in designated areas only. Cell phone calls should be taken in the lobby. Full policy details are available at the front desk.",
        "tags": "code of conduct,rules,behavior,policy",
        "is_featured": False,
    },

    # --- Technology Help ---
    {
        "entry_type": "faq",
        "category": "Technology Help",
        "title": "How do I use the public computers?",
        "summary": "Log in with your library card for 2-hour sessions.",
        "content": "Public computers are available at every branch on a first-come, first-served basis. Log in with your library card number and PIN. Sessions are 2 hours, with extensions available if no one is waiting. Computers include internet access, Microsoft Office, and printing. Staff are available to help you get started.",
        "tags": "computers,public computers,internet,login",
        "is_featured": False,
    },
    {
        "entry_type": "faq",
        "category": "Technology Help",
        "title": "Can I borrow a laptop or hotspot?",
        "summary": "Chromebooks and WiFi hotspots available for checkout.",
        "content": "L30 lends Chromebook laptops (7-day loan) and portable WiFi hotspots (14-day loan) to cardholders in good standing. Check availability in our catalog under 'Technology' or ask at the front desk. A valid library card with no outstanding replacement fees is required. Hotspots provide unlimited data on the T-Mobile network.",
        "tags": "laptop,hotspot,Chromebook,technology lending,WiFi device",
        "is_featured": False,
    },

    # --- Reading Programs ---
    {
        "entry_type": "faq",
        "category": "Reading Programs",
        "title": "How do reading challenges work?",
        "summary": "Join reading challenges to earn badges and track your goals.",
        "content": "L30 runs reading challenges throughout the year for all ages. Log into your account, join an active challenge, and track books as you read them. Earn digital badges and unlock milestones. Challenges include Summer Reading (June-August), Winter Reading (December-February), and themed monthly challenges. Check the Reading Programs page for current challenges.",
        "tags": "reading challenge,badges,goals,tracking",
        "is_featured": False,
    },

    # --- AI Tools ---
    {
        "entry_type": "faq",
        "category": "AI Tools",
        "title": "What AI tools does the library offer?",
        "summary": "L30 provides AI-powered search, recommendations, and a reference chatbot.",
        "content": "L30 uses AI to enhance your library experience. Our catalog features AI-powered search and personalized reading recommendations. The Ask a Librarian chatbot can answer common questions 24/7. All AI features are optional and your reading history is never shared with third parties. Staff are always available for in-depth research help.",
        "tags": "AI,artificial intelligence,chatbot,recommendations",
        "is_featured": False,
    },

    # --- Learning & Courses ---
    {
        "entry_type": "faq",
        "category": "Learning & Courses",
        "title": "What online courses are available?",
        "summary": "Access thousands of free courses through LinkedIn Learning and more.",
        "content": "Your library card gives you free access to LinkedIn Learning (formerly Lynda.com) with thousands of courses on business, technology, and creative skills. We also offer Universal Class for continuing education and Coursera for select academic courses. Access these platforms through the Digital Resources page with your library card.",
        "tags": "courses,online learning,LinkedIn Learning,education",
        "is_featured": False,
    },

    # --- Indie Catalog ---
    {
        "entry_type": "faq",
        "category": "Indie Catalog",
        "title": "What are indie ebooks?",
        "summary": "Discover self-published and independent press titles in our collection.",
        "content": "L30's indie catalog features ebooks from independent authors and small presses. These titles are vetted by our staff for quality and made available for digital lending. Browse the Indie section in our catalog to discover unique voices and stories you won't find in traditional publishing. Authors can submit their work through our indie submission portal.",
        "tags": "indie,self-published,independent,ebooks,authors",
        "is_featured": False,
    },
]


# ============================================================================
# Guide Entries (entry_type = "guide")
# ============================================================================

GUIDES = [
    {
        "entry_type": "guide",
        "category": "Digital Resources",
        "title": "Getting Started with Libby",
        "summary": "Step-by-step guide to downloading and using the Libby app.",
        "content": "1. Download the Libby app from the App Store or Google Play.\n2. Open the app and tap 'Find My Library'.\n3. Search for 'L30 Community Library' and select it.\n4. Enter your library card number and PIN.\n5. Browse the collection, tap a title, and choose 'Borrow'.\n6. Read in the app or send to your Kindle.\n\nTips: Use 'Tags' to organize your reading list. Set notification preferences to get alerts when holds are ready. Libby syncs across all your devices automatically.",
        "tags": "Libby,app,ebooks,audiobooks,setup guide",
        "is_featured": True,
    },
    {
        "entry_type": "guide",
        "category": "Account & Membership",
        "title": "Managing Your Account Online",
        "summary": "How to view holds, renewals, reading history, and account settings.",
        "content": "Log into your account at l30.org to:\n\n- View and renew checked-out items\n- Place and manage holds\n- Update your email, phone, and notification preferences\n- View your reading history (if opted in)\n- Pay any replacement fees\n- Register for events and reading programs\n\nYour PIN is the last 4 digits of your phone number by default. Change it in Account Settings for better security.",
        "tags": "account,online,manage,holds,renewals,settings",
        "is_featured": False,
    },
    {
        "entry_type": "guide",
        "category": "Technology Help",
        "title": "Using the 3D Printers",
        "summary": "How to submit a 3D print job at the Makerspace.",
        "content": "The Makerspace at our Main Branch has two 3D printers available for public use.\n\n1. Prepare your file: We accept .STL and .OBJ formats. Maximum print size is 8\"x8\"x8\".\n2. Submit online: Upload your file through the Makerspace page on our website.\n3. Staff review: A Makerspace staff member will review your file and contact you with a time and cost estimate.\n4. Print and pickup: Prints take 1-8 hours depending on size. You'll be notified when it's ready.\n\nCost: $0.10 per gram of filament. Colors available: white, black, red, blue, green.",
        "tags": "3D printing,makerspace,maker,printing,STL",
        "is_featured": False,
    },
    {
        "entry_type": "guide",
        "category": "Services",
        "title": "Requesting an Interlibrary Loan",
        "summary": "How to borrow items from other library systems.",
        "content": "Can't find what you need in our catalog? Request it from another library!\n\n1. Search our catalog first to confirm we don't own the item.\n2. Click 'Request via ILL' on the catalog page, or visit the Interlibrary Loan form under Services.\n3. Provide as much detail as possible: title, author, ISBN, edition.\n4. We'll locate the item and notify you when it arrives (typically 1-3 weeks).\n5. ILL items have their own loan period set by the lending library.\n\nILL is free for books. Fees may apply for articles or rare materials.",
        "tags": "ILL,interlibrary loan,request,borrow,other libraries",
        "is_featured": False,
    },
]


# ============================================================================
# Policy Entries (entry_type = "policy")
# ============================================================================

POLICIES = [
    {
        "entry_type": "policy",
        "category": "Policies",
        "title": "Privacy & Data Collection Policy",
        "summary": "How L30 protects your personal information and reading history.",
        "content": "L30 is committed to protecting patron privacy.\n\n- We collect only the minimum information needed to provide library services.\n- Reading history is opt-in only and can be deleted at any time.\n- We do not share patron data with third parties except as required by law.\n- Patron records are purged 3 years after account inactivity.\n- WiFi usage is not logged or monitored.\n- AI features use anonymized data only.\n\nFull privacy policy: l30.org/privacy",
        "tags": "privacy,data,personal information,GDPR,reading history",
        "is_featured": False,
    },
    {
        "entry_type": "policy",
        "category": "Policies",
        "title": "Collection Development Policy",
        "summary": "How we select materials for the library's collection.",
        "content": "L30's collection is developed to serve the diverse interests and needs of our community. Materials are selected by professional librarians based on:\n\n- Community demand and relevance\n- Critical reviews and professional recommendations\n- Representation of diverse viewpoints\n- Local interest and historical significance\n- Budget and space considerations\n\nWe do not censor materials. Patrons may submit a Request for Reconsideration form if they have concerns about specific items.",
        "tags": "collection,selection,materials,censorship,reconsideration",
        "is_featured": False,
    },
    {
        "entry_type": "policy",
        "category": "Borrowing & Returns",
        "title": "Loan Periods & Limits",
        "summary": "Standard loan periods for all material types.",
        "content": "Loan periods by material type:\n\n- Books: 21 days, 3 renewals\n- DVDs/Blu-ray: 7 days, 1 renewal\n- Audiobooks (physical): 21 days, 3 renewals\n- Magazines: 14 days, 2 renewals\n- Ebooks/digital audiobooks: 14 or 21 days, auto-return\n- Hotspots: 14 days, no renewal\n- Laptops: 7 days, 1 renewal\n- Museum passes: 3 days, no renewal\n\nItems with holds cannot be renewed. Overdue items accrue no fines but may result in borrowing restrictions after 30 days.",
        "tags": "loan periods,limits,renewals,checkout,due dates",
        "is_featured": True,
    },
]


# ============================================================================
# How-To Entries (entry_type = "how-to")
# ============================================================================

HOW_TOS = [
    {
        "entry_type": "how-to",
        "category": "Services",
        "title": "How to Reserve a Study Room",
        "summary": "Book a study room online in just a few steps.",
        "content": "1. Go to l30.org/rooms\n2. Select your preferred branch and date.\n3. Browse available rooms and time slots.\n4. Click 'Reserve' and log in with your library card.\n5. You'll receive a confirmation email with your reservation details.\n\nRules:\n- Maximum 2-hour reservation per day\n- Cancel at least 1 hour before your slot if you can't make it\n- Rooms not claimed within 15 minutes of start time are released\n- Food and drinks are allowed in meeting rooms only",
        "tags": "study room,reserve,book,meeting room",
        "is_featured": False,
    },
    {
        "entry_type": "how-to",
        "category": "Events & Programs",
        "title": "How to Register for Events",
        "summary": "Find and sign up for library events online.",
        "content": "1. Visit l30.org/events to see upcoming programs.\n2. Use the filters to browse by category, branch, or age group.\n3. Click on an event for full details.\n4. If registration is required, click 'Register' and log in.\n5. You'll receive a confirmation email and a reminder before the event.\n\nCan't make it? Cancel your registration so others can attend. Walk-ins are welcome at most events if space permits.",
        "tags": "events,register,sign up,programs,calendar",
        "is_featured": False,
    },
    {
        "entry_type": "how-to",
        "category": "Borrowing & Returns",
        "title": "How to Place a Hold",
        "summary": "Reserve items that are currently checked out.",
        "content": "1. Find the item in our catalog at l30.org/catalog.\n2. Click 'Place Hold'.\n3. Select your preferred pickup branch.\n4. You'll be placed in the hold queue.\n5. When the item is available, you'll get an email/text notification.\n6. Pick up within 7 days from the holds shelf at your chosen branch.\n\nYou can have up to 25 active holds at a time. Manage your holds in your account under 'My Holds'.",
        "tags": "holds,reserve,wait list,pickup",
        "is_featured": False,
    },
]


# ============================================================================
# Read-Alike Entries (entry_type = "read-alike")
# ============================================================================

READ_ALIKES = [
    {
        "entry_type": "read-alike",
        "category": "Borrowing & Returns",
        "title": "If You Liked 'Project Hail Mary'",
        "summary": "Similar science fiction reads for Andy Weir fans.",
        "content": "Fans of Andy Weir's blend of humor and hard science will enjoy these titles.",
        "if_you_liked": "Project Hail Mary",
        "if_you_liked_author": "Andy Weir",
        "then_try": "The Murderbot Diaries",
        "then_try_author": "Martha Wells",
        "reason": "Same blend of humor, heart, and science fiction. A self-aware security robot navigating human relationships while solving mysteries across the galaxy.",
        "tags": "science fiction,humor,space,AI",
        "is_featured": True,
    },
    {
        "entry_type": "read-alike",
        "category": "Borrowing & Returns",
        "title": "If You Liked 'The Nightingale'",
        "summary": "Historical fiction with strong female protagonists.",
        "content": "Readers who loved Kristin Hannah's WWII epic will enjoy these powerful historical novels.",
        "if_you_liked": "The Nightingale",
        "if_you_liked_author": "Kristin Hannah",
        "then_try": "The Alice Network",
        "then_try_author": "Kate Quinn",
        "reason": "Another gripping WWII novel featuring brave women working as spies. Dual timeline structure that keeps you turning pages.",
        "tags": "historical fiction,WWII,women,war",
        "is_featured": True,
    },
    {
        "entry_type": "read-alike",
        "category": "Borrowing & Returns",
        "title": "If You Liked 'Educated'",
        "summary": "Powerful memoirs about overcoming adversity.",
        "content": "If Tara Westover's memoir moved you, try these extraordinary true stories.",
        "if_you_liked": "Educated",
        "if_you_liked_author": "Tara Westover",
        "then_try": "The Glass Castle",
        "then_try_author": "Jeannette Walls",
        "reason": "Another unforgettable memoir about growing up in an unconventional family and finding your own path through education and resilience.",
        "tags": "memoir,education,family,resilience",
        "is_featured": False,
    },
    {
        "entry_type": "read-alike",
        "category": "Borrowing & Returns",
        "title": "If You Liked 'Where the Crawdads Sing'",
        "summary": "Atmospheric literary fiction with mystery elements.",
        "content": "Loved the North Carolina marshes? Try these evocative literary mysteries.",
        "if_you_liked": "Where the Crawdads Sing",
        "if_you_liked_author": "Delia Owens",
        "then_try": "The Great Alone",
        "then_try_author": "Kristin Hannah",
        "reason": "A stunning setting (1970s Alaska), a coming-of-age story, and a mystery woven through a tale of survival and resilience in the wilderness.",
        "tags": "literary fiction,mystery,nature,coming of age",
        "is_featured": False,
    },
    {
        "entry_type": "read-alike",
        "category": "Borrowing & Returns",
        "title": "If You Liked 'Atomic Habits'",
        "summary": "Practical self-improvement books backed by research.",
        "content": "If James Clear's habit-building framework resonated, explore these evidence-based reads.",
        "if_you_liked": "Atomic Habits",
        "if_you_liked_author": "James Clear",
        "then_try": "Tiny Habits",
        "then_try_author": "BJ Fogg",
        "reason": "Stanford behavior scientist BJ Fogg's approach to building habits through small, easy changes. More academic depth but equally practical and actionable.",
        "tags": "self-improvement,habits,productivity,nonfiction",
        "is_featured": False,
    },
]


# ============================================================================
# FAQ Patterns (for chatbot matching)
# ============================================================================

# Maps FAQ title substring -> list of pattern variations
# These will be linked to the actual FAQ entry IDs after insertion
FAQ_PATTERN_TEMPLATES = {
    "How do I get a library card?": [
        {"pattern_text": "how do i get a library card", "pattern_keywords": "library card,sign up,register,new card", "match_type": "keyword", "priority": 10},
        {"pattern_text": "where can i sign up", "pattern_keywords": "sign up,register,enroll", "match_type": "keyword", "priority": 5},
        {"pattern_text": "i need a library card", "pattern_keywords": "need,want,library card", "match_type": "keyword", "priority": 5},
    ],
    "How do I reset my password?": [
        {"pattern_text": "forgot my password", "pattern_keywords": "forgot,password,reset,login", "match_type": "keyword", "priority": 10},
        {"pattern_text": "can't log in", "pattern_keywords": "cant,login,access,locked out", "match_type": "keyword", "priority": 5},
    ],
    "How many items can I check out?": [
        {"pattern_text": "how many books can i check out", "pattern_keywords": "how many,checkout,limit,books", "match_type": "keyword", "priority": 10},
        {"pattern_text": "what is the checkout limit", "pattern_keywords": "limit,maximum,checkout", "match_type": "keyword", "priority": 5},
    ],
    "How do I renew my books?": [
        {"pattern_text": "how do i renew", "pattern_keywords": "renew,renewal,extend,due date", "match_type": "keyword", "priority": 10},
        {"pattern_text": "my books are due", "pattern_keywords": "due,overdue,renew,extend", "match_type": "keyword", "priority": 5},
    ],
    "What happens if I return items late?": [
        {"pattern_text": "do you charge late fees", "pattern_keywords": "late fees,fines,overdue,charges", "match_type": "keyword", "priority": 10},
        {"pattern_text": "are there fines", "pattern_keywords": "fines,fees,late,penalty", "match_type": "keyword", "priority": 5},
    ],
    "How do I download ebooks?": [
        {"pattern_text": "how do i get ebooks", "pattern_keywords": "ebooks,download,digital,borrow", "match_type": "keyword", "priority": 10},
        {"pattern_text": "how does libby work", "pattern_keywords": "libby,app,ebooks,audiobooks", "match_type": "keyword", "priority": 5},
    ],
    "Is there free WiFi?": [
        {"pattern_text": "is there wifi", "pattern_keywords": "wifi,wireless,internet,network", "match_type": "keyword", "priority": 10},
        {"pattern_text": "what is the wifi password", "pattern_keywords": "wifi,password,connect,network", "match_type": "keyword", "priority": 5},
    ],
    "Can I print from my phone?": [
        {"pattern_text": "can i print from my phone", "pattern_keywords": "print,phone,mobile,wireless printing", "match_type": "keyword", "priority": 10},
        {"pattern_text": "how do i print", "pattern_keywords": "print,printing,printer,how to", "match_type": "keyword", "priority": 5},
    ],
]


# ============================================================================
# Seasonal FAQ Templates
# ============================================================================

SEASONAL_FAQ_TEMPLATES = [
    {
        "faq_title": "What is Summer Reading?",
        "season": "summer",
        "start_date": "05-15",
        "end_date": "08-31",
        "priority": 10,
        "seasonal_note": "Summer Reading program runs June through August!",
    },
    {
        "faq_title": "How do reading challenges work?",
        "season": "winter",
        "start_date": "12-01",
        "end_date": "02-28",
        "priority": 5,
        "seasonal_note": "Winter Reading Challenge is active!",
    },
    {
        "faq_title": "Do I need to register for events?",
        "season": "summer",
        "start_date": "06-01",
        "end_date": "08-15",
        "priority": 3,
        "seasonal_note": "Summer programs fill up fast — register early!",
    },
]


# ============================================================================
# Main seed function
# ============================================================================


async def seed_knowledge_base_public(db: AsyncSession) -> None:
    """Seed the patron-facing knowledge base with FAQs, guides, policies, how-tos, and read-alikes."""

    # Check if already seeded (more than 1 entry means we've run before)
    result = await db.execute(select(KnowledgeEntry))
    existing = result.scalars().all()
    if len(existing) > 5:
        logger.info("Knowledge base already seeded (%d entries), skipping", len(existing))
        return

    logger.info("Seeding patron-facing knowledge base...")

    # Combine all entries
    all_entries = FAQS + GUIDES + POLICIES + HOW_TOS + READ_ALIKES

    # Track created entries by title for FK linking
    entry_map: dict[str, int] = {}

    for entry_data in all_entries:
        entry = KnowledgeEntry(
            category=entry_data["category"],
            entry_type=entry_data["entry_type"],
            title=entry_data["title"],
            summary=entry_data.get("summary"),
            content=entry_data["content"],
            tags=entry_data.get("tags"),
            is_featured=entry_data.get("is_featured", False),
            added_by_name="Library Staff",
            source_type="manual",
            review_status="approved",
            # Read-alike fields
            if_you_liked=entry_data.get("if_you_liked"),
            if_you_liked_author=entry_data.get("if_you_liked_author"),
            then_try=entry_data.get("then_try"),
            then_try_author=entry_data.get("then_try_author"),
            reason=entry_data.get("reason"),
        )
        db.add(entry)
        await db.flush()  # Get the ID
        entry_map[entry_data["title"]] = entry.id

    logger.info("Created %d knowledge base entries", len(all_entries))

    # --- Seed FAQ Patterns ---
    for faq_title, patterns in FAQ_PATTERN_TEMPLATES.items():
        entry_id = entry_map.get(faq_title)
        if not entry_id:
            logger.warning("FAQ pattern references unknown title: %s", faq_title)
            continue

        for pattern_data in patterns:
            pattern = FAQPattern(
                knowledge_entry_id=entry_id,
                pattern_text=pattern_data["pattern_text"],
                pattern_keywords=pattern_data.get("pattern_keywords"),
                match_type=pattern_data["match_type"],
                priority=pattern_data.get("priority", 1),
            )
            db.add(pattern)

    logger.info("Created FAQ patterns for %d entries", len(FAQ_PATTERN_TEMPLATES))

    # --- Fix orphaned seasonal_faqs ---
    # Delete old seasonal_faqs that all point to entry ID 1
    await db.execute(delete(SeasonalFAQ))

    for seasonal_data in SEASONAL_FAQ_TEMPLATES:
        entry_id = entry_map.get(seasonal_data["faq_title"])
        if not entry_id:
            logger.warning("Seasonal FAQ references unknown title: %s", seasonal_data["faq_title"])
            continue

        seasonal = SeasonalFAQ(
            knowledge_entry_id=entry_id,
            season=seasonal_data["season"],
            start_date=seasonal_data["start_date"],
            end_date=seasonal_data["end_date"],
            priority=seasonal_data.get("priority", 1),
            seasonal_note=seasonal_data.get("seasonal_note"),
            created_by_id=2,  # Admin User
        )
        db.add(seasonal)

    logger.info("Re-seeded %d seasonal FAQs", len(SEASONAL_FAQ_TEMPLATES))

    await db.commit()

    # Fix auto-increment sequence
    await db.execute(
        select(KnowledgeEntry.id).order_by(KnowledgeEntry.id.desc()).limit(1)
    )

    logger.info("Knowledge base public seed complete!")
```

- [ ] **Step 2: Register in seeder.py**

In `backend/app/seeds/seeder.py`, add the import and registration:

Add import (after line 18):

```python
from app.seeds.seed_knowledge_base_public import seed_knowledge_base_public
```

Add the seed task to the task list at the appropriate priority (NORMAL, after staff knowledge base).

- [ ] **Step 3: Run the seed**

```bash
docker exec l30-backend python -c "
import asyncio
from app.core.database import async_session_factory
from app.seeds.seed_knowledge_base_public import seed_knowledge_base_public

async def run():
    async with async_session_factory() as db:
        await seed_knowledge_base_public(db)

asyncio.run(run())
"
```

- [ ] **Step 4: Fix auto-increment sequence**

```bash
docker exec l30-database psql -U l30 -d l30_library -c "SELECT setval('knowledge_entries_id_seq', (SELECT MAX(id) FROM knowledge_entries));"
docker exec l30-database psql -U l30 -d l30_library -c "SELECT setval('faq_patterns_id_seq', (SELECT MAX(id) FROM faq_patterns));"
docker exec l30-database psql -U l30 -d l30_library -c "SELECT setval('seasonal_faqs_id_seq', (SELECT MAX(id) FROM seasonal_faqs));"
```

- [ ] **Step 5: Verify seeded data**

```bash
docker exec l30-database psql -U l30 -d l30_library -c "SELECT count(*), entry_type FROM knowledge_entries GROUP BY entry_type ORDER BY entry_type;"
docker exec l30-database psql -U l30 -d l30_library -c "SELECT count(*) FROM faq_patterns;"
docker exec l30-database psql -U l30 -d l30_library -c "SELECT count(*), season FROM seasonal_faqs GROUP BY season;"
```

Expected:
- knowledge_entries: ~35 total (22 faq, 4 guide, 3 policy, 3 how-to, 5 read-alike, plus the original row)
- faq_patterns: ~16 rows
- seasonal_faqs: 3 rows (properly linked)

- [ ] **Step 6: Commit**

```bash
git add backend/app/seeds/seed_knowledge_base_public.py backend/app/seeds/seeder.py
git commit -m "feat: seed patron-facing knowledge base with FAQs, guides, policies, read-alikes"
```

---

### Task 4: Rebuild backend and verify live page

**Files:** None (deployment only)

- [ ] **Step 1: Rebuild and restart backend**

```bash
cd /opt/l30 && docker-compose -f docker-compose.prod.yml build --no-cache backend
docker-compose -f docker-compose.prod.yml up -d backend
```

- [ ] **Step 2: Health check**

```bash
curl -s http://localhost:8081/api/health
```

Expected: `{"status": "healthy"}`

- [ ] **Step 3: Verify API returns data**

```bash
curl -s http://localhost:8081/api/v1/knowledge | python3 -m json.tool | head -30
curl -s http://localhost:8081/api/v1/knowledge/faqs | python3 -m json.tool | head -30
curl -s http://localhost:8081/api/v1/knowledge/read-alikes | python3 -m json.tool | head -30
curl -s "http://localhost:8081/api/v1/knowledge?entry_type=guide" | python3 -m json.tool | head -20
curl -s "http://localhost:8081/api/v1/knowledge?category=Account%20%26%20Membership" | python3 -m json.tool | head -20
```

Expected: Each returns non-empty arrays with proper `entry_type` and `summary` fields.

- [ ] **Step 4: Verify live page at https://l30.org/help**

Open the page and confirm:
- "All Articles" tab shows cards with type badges and category labels
- "FAQs" tab shows accordion list of questions
- "Read-Alikes" tab search returns results
- Category dropdown filters work
- Type dropdown filters work

- [ ] **Step 5: Check container health**

```bash
docker-compose -f docker-compose.prod.yml ps
docker-compose -f docker-compose.prod.yml logs --tail=20 backend
```

Expected: All containers healthy, no errors in logs.
