# Indie Author Program

## Overview

The Indie Author Program allows independent authors to submit their ebooks for inclusion in the library's digital collection. The program features an AI-assisted review process, staff approval workflow, limited concurrent lending model, and MARC cataloging integration.

## Key Features

- Author registration and verification
- Ebook submission with metadata
- File upload with virus scanning
- AI-powered content review
- Staff manual review workflow
- Limited concurrent lending (simulated ownership)
- Waitlist for unavailable ebooks
- Rating and review system
- Version history and rollback
- MARC record generation and export
- Discovery integration with main catalog
- Content rating and warnings
- Duplicate detection (hash-based)

## User Roles Involved

- **Author**: Register, submit ebooks, manage submissions, view statistics
- **Patron**: Browse indie catalog, borrow ebooks, rate books, join waitlists
- **Staff Reviewer**: Review submissions, approve/reject, request revisions
- **Cataloger**: Enhance MARC records, add subject headings
- **Admin**: Manage author verification, configure settings

## Database Models

### IndieAuthor
**Table**: `indie_authors`

Key fields:
- `id`: Primary key
- `user_id`: Foreign key to users (CASCADE delete, unique)
- `pen_name`: Author's pen name (indexed)
- `bio`: Author biography
- `profile_image_url`: Profile photo
- `website_url`, `goodreads_url`, `amazon_author_url`: Verification links
- `verification_status`: pending, verified, rejected, suspended
- `verification_score`: AI-computed score (0-100)
- `verification_notes`: Internal staff notes
- `verified_at`: Verification timestamp
- `verified_by_id`: Foreign key to staff who verified
- `agreement_accepted`: Author agreement flag
- `agreement_accepted_at`: Agreement timestamp
- `agreement_version`: Agreement version (e.g., "1.0")
- `total_submissions`, `approved_books`, `rejected_books`: Statistics
- `total_borrows`: Total borrow count
- `trust_level`: 0=new, 1=established, 2=trusted

Purpose: Author profile with verification status and statistics.

Verification statuses:
- `pending`: Initial registration, awaiting staff verification
- `verified`: Approved to submit ebooks
- `rejected`: Verification failed
- `suspended`: Temporarily suspended

Trust levels (increases with successful publications):
- 0: New author (all submissions manually reviewed)
- 1: Established (some automation)
- 2: Trusted (minimal review)

### IndieEbook
**Table**: `indie_ebooks`

Key fields:
- `id`: Primary key
- `author_id`: Foreign key to indie_authors (CASCADE delete)
- `title`: Ebook title (indexed, 500 chars)
- `description`: Full description (indexed)
- `cover_url`: Cover image URL
- `file_path`: Storage path for ebook file
- `file_format`: pdf, epub, mobi, azw3, other
- `file_size_bytes`: File size
- `file_hash`: SHA-256 hash for deduplication (indexed)
- `original_filename`: Original upload filename
- `isbn`: ISBN (optional, indexed)
- `language`: Language code (default: "en")
- `genre`: Genre category (indexed)
- `subjects`: JSONB array of subject tags
- `word_count`: Estimated word count
- `page_count_estimate`: Estimated pages
- `publication_year`: Original publication year
- `content_rating`: general, teen, mature (indexed)
- `content_warnings`: JSONB array of warnings
- `submission_status`: draft, submitted, ai_review, staff_review, revision_requested, approved, rejected, unpublished (indexed)
- `submitted_at`: Submission timestamp
- `ai_quality_score`: AI score (0-100)
- `ai_review_notes`: JSONB AI analysis
- `ai_reviewed_at`: AI review timestamp
- `ai_flagged_issues`: JSONB list of issues
- `staff_reviewer_id`: Foreign key to staff reviewer
- `staff_review_notes`: Staff notes
- `staff_reviewed_at`: Staff review timestamp
- `approved_at`, `rejected_at`, `rejection_reason`: Decision tracking
- `lending_enabled`: Lending on/off flag
- `total_copies`: Virtual copies available (default: 5)
- `borrow_duration_days`: Loan period (default: 14)
- `total_borrows`: Total borrow count
- `current_borrows`: Active borrow count
- `average_rating`: Average rating (1-5)
- `rating_count`: Number of ratings

MARC cataloging fields:
- `marc_leader`: MARC leader field
- `marc_008`: Fixed-length data elements
- `lcsh_subjects`: JSONB array of LC subject headings
- `lc_call_number`: LC call number
- `dewey_number`: Dewey decimal number
- `marc_notes`: JSONB additional notes
- `cataloged_by_id`: Foreign key to cataloger
- `cataloged_at`: Cataloging timestamp
- `marc_exported`: Export flag
- `marc_exported_at`: Export timestamp

Computed properties:
- `available_copies`: total_copies - current_borrows
- `is_available`: status==approved AND lending_enabled AND available_copies > 0

Relationships:
- `author`: Author profile
- `staff_reviewer`: Staff reviewer
- `cataloged_by`: Cataloger
- `reviews`: Submission review records
- `borrows`: Borrow records
- `versions`: Version history

Submission statuses:
- `draft`: Being created by author
- `submitted`: Submitted for review
- `ai_review`: AI reviewing content
- `staff_review`: Awaiting staff review
- `revision_requested`: Needs changes from author
- `approved`: Approved for lending
- `rejected`: Rejected
- `unpublished`: Previously approved, now removed

Content ratings:
- `general`: All ages
- `teen`: 13+ (mild content)
- `mature`: 18+ (adult content, age-gated)

File formats:
- `pdf`: PDF ebook
- `epub`: EPUB format
- `mobi`: MOBI format
- `azw3`: Amazon AZW3 format
- `other`: Other formats

### EbookSubmissionReview
**Table**: `ebook_submission_reviews`

Key fields:
- `id`: Primary key
- `ebook_id`: Foreign key to indie_ebooks (CASCADE delete)
- `review_type`: ai_auto, staff_manual, community_flag
- `reviewer_id`: Foreign key to reviewer (null for AI)
- `decision`: approve, reject, needs_revision, escalate
- `notes`: Review notes
- `ai_analysis`: JSONB AI analysis data
- `flagged_content`: JSONB specific flagged content

Purpose: Audit trail of all reviews (AI and manual).

Review types:
- `ai_auto`: Automated AI review
- `staff_manual`: Manual staff review
- `community_flag`: Flagged by patron

Review decisions:
- `approve`: Approve for publication
- `reject`: Reject submission
- `needs_revision`: Request changes
- `escalate`: Escalate to senior staff

### IndieEbookBorrow
**Table**: `indie_ebook_borrows`

Key fields:
- `id`: Primary key
- `ebook_id`: Foreign key to indie_ebooks (CASCADE delete, indexed)
- `user_id`: Foreign key to users (CASCADE delete, indexed)
- `borrowed_at`: Borrow timestamp
- `due_at`: Due date
- `returned_at`: Return timestamp (nullable)
- `status`: active, returned, expired (indexed)
- `access_token`: Unique access token (indexed)
- `download_count`: Number of downloads
- `max_downloads`: Download limit (default: 5)
- `rating`: Optional rating (1-5) after return

Purpose: Track individual borrows with DRM-lite access control.

Borrow statuses:
- `active`: Currently borrowed
- `returned`: Returned early
- `expired`: Auto-returned at due date

Access control:
- Unique access_token required for download
- Limited downloads prevent sharing
- Token rotates on new borrow

### IndieEbookWaitlist
**Table**: `indie_ebook_waitlist`

Key fields:
- `id`: Primary key
- `ebook_id`: Foreign key to indie_ebooks (CASCADE delete, indexed)
- `user_id`: Foreign key to users (CASCADE delete, indexed)
- `position`: Queue position
- `notified_at`: Notification timestamp
- `notification_expires_at`: Notification expiration

Purpose: Queue for unavailable ebooks.

### IndieEbookVersion
**Table**: `indie_ebook_versions`

Key fields:
- `id`: Primary key
- `ebook_id`: Foreign key to indie_ebooks (CASCADE delete, indexed)
- `version_number`: Sequential version number
- `snapshot`: JSONB full state before change
- `changed_fields`: JSONB list of modified fields
- `changed_by_id`: Foreign key to user who made change
- `changed_at`: Change timestamp
- `change_reason`: Optional reason for change

Versioned fields:
- title, description, cover_url, genre, subjects
- language, isbn, publication_year
- content_rating, content_warnings

Purpose: Version history for audit and rollback.

### PublicDomainHash
**Table**: `public_domain_hashes`

Key fields:
- `id`: Primary key
- `file_hash`: SHA-256 hash (unique, indexed)
- `title`: Public domain work title
- `author`: Author
- `source`: Source (e.g., "Project Gutenberg")

Purpose: Prevent authors from claiming public domain works as their own.

## API Endpoints

### Author Registration and Profile

#### Register as Author
```
POST /indie/authors/register
Body: { "pen_name": "...", "bio": "...", "website_url": "..." }
Rate limit: 5/hour
```
- Requires user account
- Accepts author agreement
- Creates author profile with pending verification
- One profile per user

#### Get My Author Profile
```
GET /indie/authors/me
```
- Returns author profile
- Includes verification status
- Shows statistics

#### Update Author Profile
```
PATCH /indie/authors/me
Body: { "bio": "Updated bio", "profile_image_url": "..." }
```
- Updates profile information
- Cannot change verification status

#### Get Author Dashboard
```
GET /indie/authors/me/dashboard
```
- Returns statistics:
  - Total books
  - Published books
  - Pending review count
  - Total borrows
  - Current borrows
  - Average rating
  - Trust level
  - Verification status

### Ebook Management (Author)

#### Create Ebook
```
POST /indie/ebooks
Body: { "title": "...", "description": "...", "genre": "...", ... }
```
- Requires verified author
- Creates ebook record (metadata only)
- Status: draft
- Checks for duplicate title by author

#### Upload Ebook File
```
POST /indie/ebooks/{ebook_id}/upload
Body: multipart/form-data with file
```
- Requires verified author
- Validates file format
- Scans for viruses
- Calculates SHA-256 hash
- Checks against public domain hashes
- Stores file securely
- Updates ebook record

#### Submit for Review
```
POST /indie/ebooks/{ebook_id}/submit
```
- Validates completeness (title, description, file)
- Changes status to submitted
- Triggers AI review
- Notifies staff

#### Update Ebook (Draft)
```
PATCH /indie/ebooks/{ebook_id}
Body: { "description": "...", "subjects": [...] }
```
- Only draft or revision_requested status
- Creates version record
- Updates metadata

#### Get My Ebooks
```
GET /indie/ebooks
Query: status, page, per_page
```
- Returns author's ebooks
- Filter by status
- Paginated

#### Delete Ebook
```
DELETE /indie/ebooks/{ebook_id}
```
- Only draft status
- Deletes file
- Removes from database

### Staff Review Workflow

#### List Submissions for Review
```
GET /indie/review/pending
Query: status, page, per_page
```
- Staff only
- Returns submissions needing review
- Filter by status (submitted, ai_review, staff_review)

#### Get Submission Details
```
GET /indie/review/{ebook_id}
```
- Staff only
- Returns full ebook details
- Includes AI analysis
- Shows author info

#### Approve Submission
```
POST /indie/review/{ebook_id}/approve
Body: { "notes": "Well-written, approved" }
```
- Staff only
- Changes status to approved
- Records staff reviewer and timestamp
- Makes available for borrowing
- Notifies author

#### Reject Submission
```
POST /indie/review/{ebook_id}/reject
Body: { "reason": "Contains copyrighted material" }
```
- Staff only
- Changes status to rejected
- Records rejection reason
- Notifies author

#### Request Revision
```
POST /indie/review/{ebook_id}/request-revision
Body: { "notes": "Please add content warnings" }
```
- Staff only
- Changes status to revision_requested
- Allows author to edit
- Notifies author

### Patron Borrowing

#### Browse Indie Catalog
```
GET /indie/catalog
Query: genre, content_rating, search, page, per_page
```
- Public access
- Returns approved ebooks
- Filter by genre, rating
- Search by title/author/description
- Shows availability

#### Get Ebook Details
```
GET /indie/catalog/{ebook_id}
```
- Public access
- Returns full ebook details
- Shows author profile
- Includes ratings/reviews
- Shows availability

#### Borrow Ebook
```
POST /indie/lending/borrow/{ebook_id}
```
- Requires user account
- Checks availability
- Creates borrow record
- Decrements available_copies
- Returns access_token
- Sends confirmation email

#### Download Ebook
```
GET /indie/lending/download/{ebook_id}
Query: access_token
```
- Validates access_token
- Checks borrow status (active)
- Increments download_count
- Enforces max_downloads limit
- Streams file

#### Return Ebook
```
POST /indie/lending/return/{borrow_id}
```
- Marks borrow as returned
- Increments available_copies
- Processes waitlist
- Notifies next patron

#### Get My Borrows
```
GET /indie/lending/my-borrows
Query: status
```
- Returns user's borrows
- Filter by status
- Includes ebook details

#### Join Waitlist
```
POST /indie/lending/waitlist/{ebook_id}
```
- Checks if already in queue
- Assigns queue position
- Creates waitlist record
- Returns position

#### Rate Ebook
```
POST /indie/lending/rate/{borrow_id}
Body: { "rating": 4 }
```
- After return only
- Rating 1-5 stars
- Updates ebook average_rating
- Increments rating_count

### MARC Cataloging

#### Enhance MARC Record
```
PATCH /indie/marc/{ebook_id}/catalog
Body: { "lcsh_subjects": [...], "lc_call_number": "...", ... }
```
- Cataloger only
- Adds professional cataloging
- Updates MARC fields
- Records cataloger and timestamp

#### Export MARC Records
```
GET /indie/marc/export
Query: since_date, format
```
- Staff only
- Exports MARC records for approved ebooks
- Format: MARC21 or MARCXML
- Can filter by cataloged_since date
- Marks records as exported

#### Get MARC Record
```
GET /indie/marc/{ebook_id}
```
- Staff only
- Returns MARC record for single ebook
- Includes all MARC fields

### Discovery Integration

#### Search Indie and Main Catalog
```
GET /catalog/unified-search
Query: q, include_indie
```
- Public access
- Searches both catalogs
- Merges results
- Shows source (main catalog vs indie)

#### Featured Indie Authors
```
GET /indie/discovery/featured-authors
```
- Public access
- Returns curated list of featured authors
- Based on trust level, borrow count, ratings

#### New Indie Releases
```
GET /indie/discovery/new-releases
Query: days (default: 30)
```
- Public access
- Returns recently approved ebooks
- Ordered by approval date

#### Trending Indie Ebooks
```
GET /indie/discovery/trending
```
- Public access
- Returns popular ebooks
- Based on borrow count, ratings

## Business Rules

### Author Verification Rules
1. **Agreement Required**: Must accept author agreement to register
2. **One Profile Per User**: User can only have one author profile
3. **Verification Required**: Must be verified before submitting ebooks
4. **Trust Level Progression**:
   - 0 (new): First 3 approved books require full review
   - 1 (established): After 3 approvals, lighter AI review
   - 2 (trusted): After 10 approvals, minimal review

### Submission Rules
1. **Complete Metadata**: Title, description, genre, content rating required
2. **File Required**: Must upload file before submission
3. **Format Validation**: Only accepted formats (PDF, EPUB, MOBI, AZW3)
4. **Virus Scanning**: All files scanned before acceptance
5. **Duplicate Detection**: File hash checked against existing and public domain
6. **Size Limit**: Maximum file size (e.g., 100MB)
7. **No Duplicate Titles**: Author can't have duplicate titles

### AI Review Rules
1. **Automatic Trigger**: AI review starts on submission
2. **Quality Scoring**: AI calculates quality score (0-100)
3. **Content Analysis**:
   - Grammar and spelling check
   - Structure analysis
   - Content warning detection
   - Plagiarism screening
4. **Flagging**:
   - Score < 50: Auto-flag for staff review
   - Content warnings: Flag for rating verification
   - Potential copyright issues: Flag for legal review

### Staff Review Rules
1. **Staff Discretion**: Staff can approve, reject, or request revision
2. **Revision Opportunity**: Authors can revise and resubmit
3. **Multiple Reviews**: Submission history preserved in review records
4. **Escalation**: Complex cases escalated to senior staff/admin

### Lending Rules
1. **Limited Copies**: Simulates physical ownership (default: 5 concurrent borrows)
2. **Loan Period**: Configurable (default: 14 days)
3. **Auto-Return**: Borrow expires at due date if not returned early
4. **Waitlist**: Queue for unavailable ebooks
5. **Download Limit**: Max 5 downloads per borrow (prevents sharing)
6. **Access Token**: Unique token per borrow for security
7. **One Active Borrow**: User can only borrow each ebook once at a time

### MARC Cataloging Rules
1. **Optional Enhancement**: Basic MARC auto-generated, professional cataloging optional
2. **Staff Cataloger**: Only trained catalogers can enhance MARC
3. **LC Subject Headings**: Professional vocabulary added by catalogers
4. **Export Ready**: Exportable to ILS for integration

## Workflows

### Author Registration Workflow
1. User creates library account
2. Clicks "Become an Indie Author"
3. Fills out profile:
   - Pen name
   - Bio
   - Website/social links (for verification)
4. Accepts author agreement
5. Submits registration
6. Status: pending verification
7. Staff reviews author credentials:
   - Checks website/social links
   - Verifies author legitimacy
   - AI generates verification score
8. Staff approves or rejects
9. If approved:
   - Status: verified
   - Author can submit ebooks
10. Author receives email notification

### Ebook Submission Workflow
1. Author creates new ebook entry
2. Fills out metadata:
   - Title, description
   - Genre, subjects
   - Content rating, warnings
   - ISBN (optional)
3. Saves as draft
4. Uploads file (PDF/EPUB)
5. System validates:
   - File format acceptable
   - Virus scan clean
   - Hash not in public domain database
   - File size within limit
6. Author previews and submits
7. Status: submitted

### AI Review Workflow
1. Submission triggers AI review
2. Status: ai_review
3. AI analyzes:
   - Grammar quality score
   - Structure analysis
   - Content warning detection
   - Potential copyright issues
4. AI generates:
   - Quality score (0-100)
   - Flagged issues
   - Review notes
5. If score >= 70 AND no flags:
   - Status: staff_review (light review)
6. If score < 70 OR flags present:
   - Status: staff_review (full review)
7. Creates AI review record

### Staff Review Workflow
1. Staff views pending submissions queue
2. Selects submission to review
3. Reviews:
   - Metadata accuracy
   - AI quality score
   - Flagged issues
   - Author trust level
4. Staff decision:
   - **Approve**: Status = approved, ebook available
   - **Reject**: Status = rejected, author notified with reason
   - **Request Revision**: Status = revision_requested, author can edit
5. Staff records notes
6. Author notified of decision
7. If approved:
   - Ebook appears in indie catalog
   - Available for borrowing

### Borrowing Workflow
1. Patron searches indie catalog
2. Finds interesting ebook
3. Clicks "Borrow"
4. System checks:
   - Ebook approved and lending enabled
   - Available copies > 0
   - User not already borrowing this ebook
5. Creates borrow:
   - Generates unique access_token
   - Sets due_at (now + borrow_duration_days)
   - Status: active
   - Decrements available_copies
6. Patron receives confirmation with download link
7. Patron downloads ebook (up to 5 times)
8. Patron reads ebook
9. Options at end:
   - Auto-expires at due date
   - Return early
   - Rate after return (1-5 stars)

### Waitlist Workflow
1. Patron tries to borrow unavailable ebook
2. System shows "All copies borrowed, join waitlist"
3. Patron joins waitlist
4. Assigned position #5 in queue
5. When copy becomes available:
   - Position #1 notified via email
   - 48 hour claim window
   - If not claimed, expires and position #2 notified
6. Patron borrows when notified
7. Removed from waitlist

### MARC Enhancement Workflow
1. Ebook approved, basic MARC auto-generated:
   - Title (245)
   - Author (100)
   - ISBN (020)
   - Format (leader, 008)
2. Cataloger reviews ebook
3. Adds professional cataloging:
   - LC subject headings (650)
   - LC call number (050)
   - Dewey number (082)
   - Enhanced notes (5xx)
4. Marks as cataloged
5. MARC record exportable to ILS

### Version Control Workflow
1. Author edits published ebook description
2. System creates version record:
   - Snapshot of current state
   - Changed fields: ["description"]
   - Change reason: "Updated description"
3. Applies changes
4. Version history preserved
5. If needed, staff can rollback:
   - View version history
   - Select previous version
   - Restore selected fields

## Configuration Options

### Author Settings
- Verification required (default: true)
- Minimum trust level for auto-approval (default: 2)
- Maximum submissions per author (default: unlimited)

### Ebook Settings
- Default total_copies (default: 5)
- Default borrow_duration_days (default: 14)
- Maximum file size (default: 100MB)
- Accepted file formats (default: PDF, EPUB, MOBI, AZW3)
- AI quality threshold (default: 70)

### Lending Settings
- Download limit per borrow (default: 5)
- Waitlist notification expiration (default: 48 hours)
- Auto-return on due date (default: true)

### MARC Settings
- Auto-generate basic MARC (default: true)
- Require cataloging before export (default: false)
- MARC export format (default: MARC21)

## Common Use Cases

### Use Case 1: Local Author Publishes First Book
**Actor**: Local Author
**Precondition**: Library account
**Steps**:
1. Registers as indie author
2. Provides website link
3. Staff verifies (checks website, social media)
4. Author status: verified
5. Creates ebook entry for debut novel
6. Uploads EPUB file
7. Submits for review
8. AI reviews: quality score 78, no flags
9. Staff approves after light review
10. Book appears in catalog
11. Patrons start borrowing
12. Author monitors dashboard (50 borrows in first month)
13. Trust level increases to 1

### Use Case 2: Patron Borrows Indie Ebook
**Actor**: Patron
**Precondition**: Library account
**Steps**:
1. Searches indie catalog for "mystery"
2. Finds "Murder at the Lake"
3. Views details:
   - Rating: 4.5 stars (20 ratings)
   - Available: 2 of 5 copies
4. Clicks "Borrow"
5. Downloads EPUB to e-reader
6. Reads over 2 weeks
7. Returns ebook after finishing
8. Rates 5 stars
9. Leaves review: "Great local mystery!"

### Use Case 3: AI Flags Potential Issue
**Actor**: Staff Reviewer
**Precondition**: Submission flagged by AI
**Steps**:
1. Reviews submission queue
2. Sees ebook flagged by AI
3. AI notes: "Potential copyright concern - similar to published work"
4. Staff reads sample
5. Compares to flagged work
6. Determines false positive (common trope, not plagiarism)
7. Approves with note: "AI false positive, original work"
8. Ebook published

### Use Case 4: All Copies Borrowed
**Actor**: Patron
**Precondition**: Popular ebook, all 5 copies out
**Steps**:
1. Tries to borrow popular indie ebook
2. Sees "All copies currently borrowed"
3. Joins waitlist (position #8)
4. Receives email when available (2 weeks later)
5. Has 48 hours to claim
6. Borrows ebook
7. Removed from waitlist

### Use Case 5: Cataloger Enhances MARC
**Actor**: Cataloger
**Precondition**: Approved ebook with basic MARC
**Steps**:
1. Reviews new indie ebooks
2. Selects ebook for enhancement
3. Adds LC subject headings:
   - Detective and mystery stories
   - Pacific Northwest--Fiction
4. Assigns LC call number: PS3625.X99 M87 2025
5. Adds Dewey: 813/.6
6. Marks as cataloged
7. MARC ready for ILS export

### Use Case 6: Export for ILS Integration
**Actor**: Systems Librarian
**Precondition**: Monthly MARC export routine
**Steps**:
1. Generates MARC export
2. Filter: cataloged since last export
3. Format: MARC21
4. Downloads 25 MARC records
5. Imports to ILS
6. Indie ebooks now in main catalog
7. Marks records as exported

## Edge Cases and Limitations

### Edge Case 1: Author Uploads Public Domain Work
**Scenario**: Author tries to submit "Pride and Prejudice"
**Handling**: File hash matches public domain database. Upload rejected with message: "This appears to be a public domain work. Please only submit your original content."

### Edge Case 2: Simultaneous Borrow Attempt
**Scenario**: Last copy available, two patrons click "Borrow" simultaneously
**Handling**: Database-level atomicity. First transaction wins. Second sees "No longer available, join waitlist?"

### Edge Case 3: Author Deletes Ebook with Active Borrows
**Scenario**: Author wants to delete ebook, but 3 copies currently borrowed
**Handling**: System prevents deletion with active borrows. Author must wait for borrows to expire or unpublish (makes unavailable for new borrows).

### Edge Case 4: File Format Change
**Scenario**: Author uploads PDF, later wants to replace with EPUB
**Handling**: Creates new version with different file format. System maintains both versions. Author decides which to make available.

### Edge Case 5: Virus Detected in Upload
**Scenario**: Author unknowingly uploads infected file
**Handling**: Virus scanner detects threat. Upload rejected. File immediately deleted. Author notified: "File failed security scan. Please scan your file and try again."

### Limitation 1: No DRM
Access control is "DRM-lite" (access tokens, download limits). Determined users can share files.

### Limitation 2: No Print Books
Indie program only supports ebooks. No POD or physical indie books.

### ~~Limitation 3: No Revenue Sharing~~
**RESOLVED** - The Digital Access Card system (Indie Vault) now provides revenue sharing. See [Digital Access Card System](#digital-access-card-system-indie-vault) below.

### Limitation 4: No Author-to-Reader Messaging
No built-in messaging between authors and readers. Communication via reviews only.

### Limitation 5: No Multi-Author Books
Each ebook tied to single author. Collaborations not directly supported.

### Limitation 6: No Series Tracking
No built-in series metadata. Authors must use subjects/description to indicate series.

### Limitation 7: Manual Review Bottleneck
All submissions require some staff review. No fully automated approval (intentional for quality).

## Performance Considerations

1. **File Storage**: Files stored externally (S3), not in database
2. **Hash Indexing**: File hash indexed for fast duplicate detection
3. **Full-Text Search**: Title and description indexed for search
4. **Pagination**: All list endpoints paginated
5. **Concurrent Borrow**: Atomic decrement of available_copies prevents overselling
6. **Waitlist Processing**: Batch notification job for efficiency

## Integration with Main Catalog

1. **Unified Search**: Indie ebooks searchable alongside main catalog
2. **MARC Export**: Professional cataloging allows ILS integration
3. **Discovery**: Featured on homepage, in genre browsing
4. **Circulation**: Borrows tracked separately but visible to patrons
5. **User Interface**: Seamless experience (indie ebooks clearly marked)

## Legal and Copyright Considerations

1. **Author Agreement**: Authors attest to owning rights
2. **Copyright Review**: Staff checks for copyright issues
3. **DMCA Process**: Mechanism for copyright holders to report infringement
4. **Public Domain Check**: Hash-based detection prevents plagiarism
5. **Content Moderation**: AI and staff review for inappropriate content
6. **Age Gating**: Mature content restricted to adult accounts

## Digital Access Card System (Indie Vault)

The Indie Vault allows patrons to purchase digital access cards for individual indie ebooks, with revenue shared between the author and the library.

### Revenue Model

- **Card price**: $20.00 (fixed)
- **Stripe fee**: 3.5% ($0.70)
- **Net revenue**: $19.30
- **Author share**: 50% ($9.65)
- **Library share**: 50% ($9.65)

Revenue split constants are in `app/services/digital_access_service.py`.

### Database Models

#### DigitalAccessOrder
**Table**: `digital_access_orders`

Key fields:
- `order_number`: Unique identifier (format: `DAC-YYYYMMDD-XXXX`)
- `user_id`: Patron placing the order
- `ebook_id`: The indie ebook being purchased
- `amount`: Price ($20.00 default)
- `status`: pending, approved, completed, failed, cancelled, refunded
- `stripe_payment_intent_id`: For future Stripe integration (nullable)
- `stripe_fee`, `author_share`, `library_share`: Revenue breakdown
- `approved_by_id`, `approved_at`: Manual approval tracking

#### DigitalAccessCard
**Table**: `digital_access_cards`

Key fields:
- `card_number`: Unique card identifier (format: `CARD-YYYYMMDD-XXXX`)
- `order_id`: One-to-one link to the order
- `user_id`, `ebook_id`: Card holder and ebook
- `status`: active, expired, revoked, suspended
- `access_count`: Number of times the card has been used
- `expires_at`: Optional expiration (null = no expiry)

#### IndieEbookCopyLimit
**Table**: `indie_ebook_copy_limits`

Tracks maximum digital copies per ebook and how many have been sold.

### API Endpoints

#### Patron Endpoints (authenticated)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/indie/vault/orders` | Create a new order (body: `{ "ebook_id": 1 }`) |
| GET | `/indie/vault/orders` | List patron's orders (paginated) |
| GET | `/indie/vault/orders/{id}` | Get order details |
| GET | `/indie/vault/cards` | List patron's active cards (paginated) |
| GET | `/indie/vault/cards/{id}` | Get card details |

#### Test/Demo Endpoint (authenticated)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/indie/vault/test/orders/{id}/approve` | Approve order without Stripe payment |

This endpoint simulates what the Stripe webhook will do once payment credentials are configured. It approves the order, calculates the revenue split, and issues a digital access card.

#### Admin Endpoints (admin role required)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/indie/vault/admin/orders` | List all orders (with optional status filter) |
| GET | `/indie/vault/admin/revenue` | Revenue summary dashboard |

### Order Workflow

1. Patron creates order → status: `pending`
2. Payment processed (or test-approved) → status: `completed`
3. Digital access card issued automatically
4. Patron can view card and access ebook

### Future: Stripe Integration

When Stripe credentials are available:
1. Add payment intent creation to `create_order`
2. Add webhook handler for `payment_intent.succeeded`
3. Webhook calls `approve_order` to issue card automatically
4. Add `payment_intent.payment_failed` handler to mark order as failed

### Seed Data

`scripts/seed_digital_access.py` creates 5 test orders:
- 2 completed orders with active cards (users 2 and 8)
- 2 pending orders awaiting approval (users 9 and 10)
- 1 failed order (user 8)

## Related Features

- **Catalog**: Unified search and discovery
- **Circulation**: Borrowing and returns
- **User Accounts**: Author and patron profiles
- **Virus Scanning**: Security for uploads

## API Service Layer

Key service functions (in `/opt/lsc/backend/app/services/`):

- `indie_ebook_service.py`: File management, upload handling
- `virus_scanner.py`: Virus scanning for uploads

## Testing Recommendations

1. **Author Verification Tests**: Verify registration and approval workflow
2. **Upload Tests**: Test file validation, virus scanning, hash checking
3. **AI Review Tests**: Mock AI scoring and flagging
4. **Approval Workflow Tests**: Ensure state transitions correct
5. **Borrowing Tests**: Verify copy management, waitlist processing
6. **Concurrency Tests**: Test simultaneous borrow attempts
7. **MARC Export Tests**: Verify correct MARC21 generation
8. **Version Tests**: Ensure rollback works correctly
9. **Security Tests**: Test access token validation, download limits
10. **Integration Tests**: Verify unified search includes indie ebooks
