<!--
Title: Staff Training: Review Management
Purpose: Review management training guide for staff
Owner: Training Team
Last-Reviewed: 2026-02-05
Status: current
Category: training
-->

# Staff Training Guide: Review Management

**Version**: 1.0
**Last Updated**: 2026-02-01
**For**: Library Staff, Content Moderators, Community Managers, Administrators

---

## Table of Contents

1. [Purpose and Overview](#purpose-and-overview)
2. [System Access](#system-access)
3. [Step-by-Step Instructions](#step-by-step-instructions)
4. [Review Management Guidelines](#review-management-guidelines)
5. [Common Scenarios](#common-scenarios)
6. [Troubleshooting](#troubleshooting)
7. [Best Practices](#best-practices)
8. [Escalation Contacts](#escalation-contacts)

---

## Purpose and Overview

### What is Review Management?

Review Management encompasses the handling, moderation, and oversight of patron-generated reviews across multiple library resources:
- **Event Reviews**: Feedback on library events and programs
- **Cannabis Strain Reviews**: Educational resource reviews (age-gated, where applicable)
- **Indie Ebook Reviews**: Reviews of self-published ebooks in the collection
- **Review Responses**: Staff and author replies to patron reviews

### Why is Review Management Important?

- **Quality Content**: Ensures reviews are helpful and constructive for other patrons
- **Community Standards**: Maintains a respectful and inclusive environment
- **Legal Protection**: Shields library from liability for inappropriate user content
- **Patron Trust**: Builds confidence in the review system
- **Author Relations**: Supports healthy dialogue between patrons and indie authors

### Scope of Review Types

#### 1. Event Reviews
- **Who Can Review**: Patrons who attended the event
- **Components**: Star rating (1-5) + optional comment
- **Moderation**: Pre-approval required (pending until staff approves)
- **Edit/Delete**: Patrons cannot edit; staff can remove

#### 2. Cannabis Strain Reviews (Age-Gated)
- **Who Can Review**: Age-verified users (21+)
- **Components**: Rating, title, review text, effects, medical benefits, pros/cons
- **Moderation**: Post-review moderation (visible immediately, staff can remove)
- **Edit/Delete**: Authors can edit anytime; authors/staff can delete

#### 3. Indie Ebook Reviews
- **Who Can Review**: Patrons who borrowed the ebook
- **Components**: Rating (1-5) + optional review text
- **Moderation**: Post-review moderation (visible immediately, staff can remove)
- **Edit/Delete**: Authors can delete within 24 hours; staff can delete anytime

### Your Role as Review Manager

As a review manager, you will:
- Monitor review submissions across all platforms
- Moderate flagged or reported reviews
- Remove inappropriate content (policy violations)
- Respond to review-related patron inquiries
- Track deleted review statistics
- Support authors with review concerns
- Document moderation decisions

### Key Statistics

- **Daily Review Volume**: 15-40 reviews (varies by season and events)
- **Average Moderation Time**: 2-3 minutes per review
- **Typical Approval Rate**: 85-90% (event reviews)
- **Deletion Rate**: 2-5% (inappropriate content)
- **Response Time Target**: 24 hours for flagged reviews

---

## System Access

### Required Permissions

You need one of the following roles:
- **STAFF** - Can moderate and delete reviews
- **ADMIN** - Full moderation access + deletion statistics
- **SUPER_ADMIN** - All capabilities + review restoration

### Logging In

1. Navigate to the staff portal at `https://library.example.com/staff`
2. Enter your staff email and password
3. Complete 2FA verification (if enabled)
4. Click "Sign In"

### Accessing Review Management Tools

**Event Review Moderation**:
- Menu: Events > Review Moderation
- URL: `https://library.example.com/events/moderation/queue`
- See STAFF_TRAINING_EVENT_MODERATION.md for detailed guide

**Deleted Reviews Dashboard**:
- Menu: Staff > Moderation > Deleted Reviews
- URL: `https://library.example.com/staff/moderation/deleted-reviews`
- Filter by review type (cannabis, indie, events)

**Deletion Statistics**:
- Menu: Staff > Moderation > Deletion Stats
- URL: `https://library.example.com/staff/moderation/deletion-stats`
- View trends and top deletion reasons

**API Access** (for advanced users):
```bash
# Get deleted reviews
curl -X GET "$BASE_URL/api/v1/staff/moderation/deleted-reviews?review_type=cannabis&days=7" \
  -H "Authorization: Bearer $STAFF_TOKEN"

# Get deletion statistics
curl -X GET "$BASE_URL/api/v1/staff/moderation/deletion-stats" \
  -H "Authorization: Bearer $STAFF_TOKEN"
```

### First Time Setup

**Browser Requirements**:
- Chrome 90+, Firefox 88+, Safari 14+, Edge 90+
- JavaScript enabled
- Cookies enabled for authentication

**Display Settings**:
- Recommended screen resolution: 1280x720 or higher
- Enable notifications for flagged reviews (optional)

---

## Step-by-Step Instructions

### Understanding Review Types and Lifecycle

#### Event Reviews Lifecycle

**Creation**:
1. Patron attends event
2. Patron submits review (rating + optional comment)
3. Review enters PENDING status (not visible to public)
4. Staff moderates (approve/reject/remove)
5. If approved, becomes visible to all patrons

**Moderation States**:
- **PENDING**: Awaiting staff review (default)
- **APPROVED**: Visible to public
- **REJECTED**: Hidden from public, patron can still see it
- **REMOVED**: Flagged as inappropriate, hidden from everyone

**Detailed Process**: See STAFF_TRAINING_EVENT_MODERATION.md

#### Cannabis Strain Reviews Lifecycle

**Creation**:
1. Age-verified user (21+) views strain information
2. User submits review with rating, text, effects, benefits
3. Review is IMMEDIATELY visible (post-moderation model)
4. Staff can remove if inappropriate

**Edit Tracking**:
- Every edit is logged in edit history
- Before/after snapshots stored
- Edit count incremented
- Staff can view full edit history

**Deletion**:
- Author can delete own review anytime
- Staff can delete any review anytime
- Soft delete (data preserved for audit)
- Deletion reason required

#### Indie Ebook Reviews Lifecycle

**Creation**:
1. Patron borrows indie ebook
2. Patron submits rating + optional review text
3. Review is IMMEDIATELY visible (post-moderation model)
4. Staff can remove if inappropriate

**Deletion**:
- Author can delete within 24 hours of posting
- Staff can delete anytime
- After 24 hours, author must contact staff for deletion
- Soft delete (data preserved)

**Restoration** (staff only):
- Staff can restore deleted indie reviews
- Restoration clears deletion metadata
- Original review content preserved

### Moderating Event Reviews

**See STAFF_TRAINING_EVENT_MODERATION.md** for comprehensive event review moderation training.

**Quick Summary**:
1. Access queue: Events > Review Moderation
2. Filter by PENDING status
3. Read review carefully
4. Choose action: Approve, Reject, or Remove
5. Provide reason for rejection/removal
6. Confirm action

**Approval Criteria**:
- Constructive feedback
- Relevant to event
- Appropriate language
- No personal attacks
- No spam or advertising

**Rejection Criteria**:
- Off-topic
- Too short/vague
- Duplicate submission
- Spam

**Removal Criteria**:
- Profanity or offensive language
- Personal attacks
- Harassment
- Private information disclosed
- Hate speech

### Deleting Cannabis Strain Reviews

#### Step 1: Identify Review to Delete

**Reasons for Deletion**:
- Patron request (patron wants to remove their own review)
- Policy violation (inappropriate content)
- Spam or advertising
- Duplicate review
- Off-topic content

**Finding the Review**:
1. Navigate to cannabis strains catalog
2. Click on specific strain
3. Scroll to reviews section
4. Locate the review to delete

#### Step 2: Verify Authorization

**Who Can Delete**:
- **Review Author**: Can delete their own review anytime
- **Staff/Admin**: Can delete any review anytime

**If Patron Requests Deletion**:
1. Verify patron identity (email, account info)
2. Confirm they are the review author
3. Ask for deletion reason (optional but helpful)
4. Proceed with deletion

#### Step 3: Execute Deletion

**Using the UI**:
1. Click "Delete" button on the review
2. Modal appears asking for deletion reason
3. Enter reason (e.g., "User requested removal", "Spam", "Inappropriate language")
4. Click "Confirm Deletion"
5. Review is soft-deleted (data preserved, hidden from public)

**Using the API**:
```bash
curl -X DELETE "$BASE_URL/api/v1/cannabis/reviews/{review_id}" \
  -H "Authorization: Bearer $STAFF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"reason": "User requested removal"}'
```

**What Happens**:
- Review marked as deleted (`is_deleted = true`)
- Deletion timestamp recorded
- Your staff ID logged as deleter
- Deletion reason saved
- Review hidden from public view
- Data preserved for audit trail

#### Step 4: Verify Deletion

**Check Public View**:
1. Log out or use incognito mode
2. Navigate to the strain page
3. Verify review no longer appears
4. Confirm rating statistics updated (excluding deleted review)

**Check Deleted Reviews Dashboard**:
1. Navigate to Staff > Moderation > Deleted Reviews
2. Filter by "cannabis" review type
3. Verify your deletion appears in the list
4. Confirm deletion reason is recorded

**Notification** (if configured):
- Patron receives optional notification that review was deleted
- Notification includes deletion reason (if provided)
- Patron can contact support if they disagree

### Deleting Indie Ebook Reviews

#### Step 1: Understand Time-Based Authorization

**Author Deletion Window**: 24 hours from posting
- Within 24 hours: Author can delete without staff help
- After 24 hours: Author must contact staff for deletion
- Staff can delete anytime regardless of age

**Why 24-Hour Limit?**
- Prevents hasty deletions
- Reduces gaming of review system
- Allows author to reconsider
- Staff oversight for older reviews

#### Step 2: Find the Review

**Via Ebook Details Page**:
1. Navigate to indie ebooks catalog
2. Click on specific ebook
3. Scroll to reviews/ratings section
4. Locate the review (shows rating + text)

**Via Borrows Dashboard** (staff):
1. Navigate to Staff > Indie Lending > Borrows
2. Filter by patron email or ebook title
3. Find the specific borrow record
4. Review is attached to the borrow record

#### Step 3: Execute Deletion

**Using the UI**:
1. Click "Delete Review" button
2. Enter deletion reason
3. Click "Confirm"
4. System checks authorization:
   - Is user the review author?
   - If yes, is it within 24 hours?
   - Is user staff?
   - If authorized, proceed; otherwise, deny

**Using the API**:
```bash
curl -X DELETE "$BASE_URL/api/v1/indie/borrows/{borrow_id}/review" \
  -H "Authorization: Bearer $STAFF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"reason": "Author requested removal within 24-hour window"}'
```

**Response Codes**:
- **204 No Content**: Deletion successful
- **403 Forbidden**: Not authorized (past 24-hour window for authors)
- **404 Not Found**: Borrow or review not found

#### Step 4: Restoration (Staff Only)

**If Review Was Deleted By Mistake**:

**Restoration Process**:
```bash
curl -X POST "$BASE_URL/api/v1/indie/borrows/{borrow_id}/review/restore" \
  -H "Authorization: Bearer $STAFF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"restore_reason": "Deleted by mistake, patron requested restoration"}'
```

**What Happens**:
- `is_review_deleted` set to `false`
- `review_deleted_at` cleared
- `review_deleted_by_id` cleared
- `deletion_reason` cleared
- Review becomes visible again
- Restore reason logged (audit trail)

**Notification**:
- Patron notified that review was restored
- Explanation provided (if applicable)

### Viewing Deleted Reviews Dashboard

#### Step 1: Access the Dashboard

**Navigation**:
- Menu: Staff > Moderation > Deleted Reviews
- URL: `/staff/moderation/deleted-reviews`

**What You See**:
- Complete list of all deleted reviews across all types
- Filterable and sortable
- Export to CSV option

#### Step 2: Filter and Search

**Filter Options**:
- **Review Type**: Cannabis, Indie, Events (future)
- **Days**: Show deletions from last N days (default: 30)
- **Deleted By**: Filter by which staff member deleted
- **Reason**: Filter by deletion reason keyword

**Example Filters**:
- "Show me all cannabis reviews deleted in past 7 days"
- "Show me all deletions by staff member Jane"
- "Show me all deletions with reason 'spam'"

#### Step 3: Analyze Deletion Data

**Columns Displayed**:
- **Review ID**: Unique identifier
- **Strain ID / Ebook ID**: Resource being reviewed
- **Review Type**: Cannabis or Indie
- **Original Author**: Who wrote the review (patron)
- **Deleted By**: Who deleted it (patron or staff member)
- **Deleted At**: When it was deleted
- **Deletion Reason**: Why it was deleted
- **Content Preview**: First 100 characters of original review

**Pagination**:
- Default: 50 entries per page
- Configurable: 20, 50, 100 per page
- Total count displayed

#### Step 4: Generate Reports

**Monthly Deletion Report**:
1. Set filter to "Last 30 Days"
2. Click "Export to CSV"
3. Open in Excel/Google Sheets
4. Analyze:
   - Total deletions by type
   - Most common deletion reasons
   - Staff member activity
   - Trends over time

**Report Metrics**:
- Total deletions
- Deletions by review type
- Deletions by staff member
- Top 10 deletion reasons
- Average deletions per day

### Viewing Deletion Statistics

#### Step 1: Access Statistics Dashboard

**Navigation**:
- Menu: Staff > Moderation > Deletion Stats
- URL: `/staff/moderation/deletion-stats`

**What You See**:
- High-level statistics
- Trend charts
- Top deletion reasons
- Comparison over time

#### Step 2: Interpret the Metrics

**Key Metrics Displayed**:
- **Total Cannabis Deleted**: All-time total
- **Total Indie Deleted**: All-time total
- **Cannabis Deleted (7 days)**: Recent activity
- **Indie Deleted (7 days)**: Recent activity
- **Cannabis Deleted (30 days)**: Monthly trend
- **Indie Deleted (30 days)**: Monthly trend
- **Top Deletion Reasons**: Up to 10 most common reasons

**Example Output**:
```json
{
  "total_cannabis_deleted": 42,
  "total_indie_deleted": 15,
  "cannabis_deleted_7d": 3,
  "indie_deleted_7d": 1,
  "cannabis_deleted_30d": 12,
  "indie_deleted_30d": 5,
  "top_deletion_reasons": [
    ["Inappropriate content", 8],
    ["Spam", 5],
    ["User requested", 12],
    ["Duplicate", 3],
    ["Off-topic", 2]
  ]
}
```

#### Step 3: Identify Trends and Patterns

**Questions to Ask**:
- Are deletions increasing or decreasing?
- What are the most common reasons?
- Is one review type seeing more deletions?
- Are certain staff members deleting more frequently?
- Do deletions spike after specific events or announcements?

**Red Flags**:
- Sudden spike in deletions (may indicate spam attack or policy change)
- High percentage of "inappropriate content" (may need better moderation guidelines)
- One staff member deleting significantly more than others (inconsistency?)
- Unusual deletion reasons (misunderstanding of policy?)

**Actions to Take**:
- **If Spam Spike**: Review submission controls, consider captcha or rate limiting
- **If Inconsistent Moderation**: Schedule team training, update guidelines
- **If Pattern of Violations**: Review content submission forms, add warnings
- **If Unusual Reasons**: Clarify deletion reason categories, provide examples

---

## Review Management Guidelines

### Content Moderation Principles

**Approve/Allow When**:
- Review is constructive and helpful
- Language is appropriate (even if critical)
- Feedback is specific and relevant
- Opinion is expressed respectfully
- Review follows community guidelines

**Remove When**:
- Personal attacks on staff, authors, or patrons
- Profanity or vulgarity
- Hate speech, discrimination, or bigotry
- Harassment or bullying
- Spam, advertising, or self-promotion
- Private information disclosure
- Copyright violations
- Off-topic or irrelevant content
- False or misleading information (malicious)

**Edge Cases** (use judgment):
- Sarcasm or humor (is it mean-spirited?)
- Strong opinions (is it respectful?)
- Criticism of library (constructive or just venting?)
- Negative reviews (are they honest feedback?)

### Cannabis Review Guidelines

**Special Considerations**:
- Reviews are educational, not promotional
- Medical claims must be reasonable (e.g., "helped my anxiety" OK, "cured my cancer" not OK)
- Subjective experiences are valid (effects vary by person)
- Encourage detailed, informative reviews

**Approve Reviews That**:
- Describe effects experienced (relaxing, energizing, etc.)
- Share medical benefits observed (pain relief, appetite, sleep)
- List pros and cons fairly
- Provide helpful context (dosage, method of use)
- Use appropriate terminology

**Remove Reviews That**:
- Make exaggerated medical claims ("cures cancer")
- Promote illegal activity
- Contain hate speech or profanity
- Include personal attacks
- Are spam or advertising
- Disclose private information

**Example of Appropriate Review**:
> "Great strain for evening use. Helped with my chronic pain and improved sleep quality. Very relaxing body high with mild cerebral effects. Pros: effective pain relief, good for insomnia, pleasant taste. Cons: can cause dry mouth, a bit sedating for daytime use. Overall 4/5 stars."

**Example Requiring Removal**:
> "This sh*t is amazing! Got me so high I couldn't feel anything. Buy from [dealer name] at [location]. Better than any pill those doctors give you. Cures everything!!!"

**Why Remove**: Profanity, promoting illegal activity, exaggerated claims

### Indie Ebook Review Guidelines

**Special Considerations**:
- Support healthy author-reader relationship
- Encourage honest feedback
- Protect authors from abusive reviews
- Protect readers from fake/biased reviews

**Approve Reviews That**:
- Provide honest assessment of book quality
- Discuss plot, characters, writing style
- Share what reader liked/disliked
- Recommend or don't recommend (with reasons)
- Express opinions respectfully

**Remove Reviews That**:
- Attack author personally (vs. critiquing work)
- Contain profanity or offensive language
- Are off-topic (discussing author's politics, not book)
- Are obviously fake (spam, promotional)
- Violate author's privacy (e.g., "I know this author and...")
- Contain spoilers without warning (library policy)

**Example of Appropriate Negative Review**:
> "Unfortunately, this book didn't work for me. The pacing was slow in the first half, and I found the characters underdeveloped. The premise was interesting, but the execution fell short. 2/5 stars."

**Example Requiring Removal**:
> "This author is a terrible person and shouldn't be allowed to publish. I know them personally and they're a fraud. Save your time and don't read this garbage."

**Why Remove**: Personal attack on author (not about the book)

### Review Response Guidelines (Staff and Authors)

**Who Can Respond**:
- Library staff (to any review)
- Event organizers/speakers (to event reviews)
- Indie authors (to reviews of their books)

**Response Best Practices**:
- Thank reviewer for feedback
- Address specific concerns raised
- Maintain professional tone
- Don't argue or defend excessively
- Use as opportunity to clarify or improve
- Keep responses brief and on-topic

**Example of Good Staff Response** (to negative event review):
> "Thank you for your feedback. We're sorry the event didn't meet your expectations. We've noted your suggestion about more time for Q&A and will incorporate that into future events. We appreciate you taking the time to share your thoughts."

**Example of Good Author Response** (to indie ebook review):
> "Thank you for reading and reviewing my book. I appreciate your honest feedback about the pacing. I'm working on improving this aspect in my next book. Thanks for giving it a chance!"

**Example of Inappropriate Response** (would be removed):
> "You clearly didn't understand the book. Your review is unfair and wrong. If you had actually paid attention, you'd see the characters are well-developed. Don't leave reviews if you don't know what you're talking about."

**Why Remove**: Argumentative, disrespectful to reviewer

### Deletion Reason Standardization

**Use Consistent Deletion Reasons** for better analytics:

**Standard Reasons**:
- "User requested removal"
- "Inappropriate language / Profanity"
- "Personal attack / Harassment"
- "Spam / Advertising"
- "Off-topic / Irrelevant"
- "Duplicate review"
- "Privacy violation / Personal information disclosed"
- "Hate speech / Discrimination"
- "False or misleading information"
- "Copyright violation"
- "Other policy violation (specify)"

**Provide Specific Details** when applicable:
- Good: "Spam - promoting external website"
- Better than: "Spam"

**Document Unusual Cases**:
- If deletion reason doesn't fit standard categories, explain
- Include context for future reference
- Consider adding to standard reasons if pattern emerges

---

## Common Scenarios

### Scenario 1: Patron Requests Deletion of Their Review After 24-Hour Window (Indie Ebook)

**Situation**: Patron emailed saying "I want to delete my review of [Ebook Title] but the delete button is grayed out."

**Explanation**:
- Indie ebook reviews can only be self-deleted within 24 hours
- After 24 hours, patron must contact staff
- This prevents gaming the system (deleting old negative reviews)

**Process**:
1. **Verify Identity**: Confirm patron is the review author
   - Check patron email matches review author email
   - Verify account details

2. **Locate the Review**:
   - Search for ebook title in indie catalog
   - Find patron's review
   - Note review age (past 24 hours?)

3. **Ask for Reason** (optional but recommended):
   - "May I ask why you'd like to remove your review?"
   - Common reasons: Changed mind, book updated by author, made a mistake

4. **Execute Deletion**:
   - If reason is valid, proceed with deletion
   - Use deletion reason: "User requested removal after 24-hour window - [brief context]"
   - Confirm deletion with patron

**Response Template**:
```
Dear [Patron Name],

Thank you for contacting us. I can help you delete your review of
"[Ebook Title]."

For your records, our policy allows self-deletion within 24 hours.
After that, we ask patrons to contact staff to prevent gaming of the
review system. I've reviewed your request and have removed the review
as requested.

The review will no longer appear on the ebook's page.

If you'd like to leave a new review in the future, you're welcome
to do so.

Sincerely,
[Your Name]
Library Staff
```

**When to Deny**:
- Request seems suspicious (e.g., author trying to delete negative review)
- Patron has pattern of deleting negative reviews
- No valid reason provided and review is legitimate

### Scenario 2: Author Disputes a Negative Review of Their Ebook

**Situation**: Indie author emails: "There's a 1-star review on my book that is completely unfair and factually wrong. Can you remove it?"

**Policy**: We don't remove negative reviews just because author disagrees

**Evaluation Checklist**:
- [ ] Is review factually accurate? (or is it opinion?)
- [ ] Does review violate content policy? (profanity, personal attacks)
- [ ] Is review constructive criticism or just bashing?
- [ ] Is review relevant to the book?
- [ ] Is review from verified borrower?

**Decision Tree**:

**If Review Violates Policy** (profanity, personal attack, etc.):
- Remove the review
- Notify author: "We've removed the review as it violated our content policy."
- Document deletion reason

**If Review is Harsh But Fair**:
- Do NOT remove
- Explain to author why review stays
- Offer to help author respond professionally
- Remind author: negative reviews can be opportunity to improve

**If Review Contains Factual Errors**:
- Check if errors are significant (e.g., "book is 500 pages" when it's 300)
- If minor errors: do not remove
- If major errors that mislead readers: consider removal on case-by-case basis
- Better option: encourage author to respond with correction

**Response Template (Review Stays)**:
```
Dear [Author Name],

Thank you for bringing this review to our attention. I've reviewed
the content and while I understand your frustration, the review does
not violate our content policy.

Our policy allows patrons to share honest opinions about books, even
if those opinions are negative. The review in question expresses the
reader's personal experience and opinion, which is permitted.

What you can do:
1. Respond to the review professionally, addressing any factual errors
2. Encourage satisfied readers to leave reviews (balances the negative)
3. Use the feedback to improve your next book

We're here to support both readers and authors, and that includes
allowing honest feedback.

Sincerely,
[Your Name]
Library Staff
```

**Response Template (Review Removed)**:
```
Dear [Author Name],

Thank you for reporting this review. After reviewing the content,
I've determined it violates our policy on [personal attacks /
profanity / off-topic content / etc.].

The review has been removed and will no longer appear on your book's page.

We appreciate you bringing this to our attention.

Sincerely,
[Your Name]
Library Staff
```

### Scenario 3: Cannabis Review with Questionable Medical Claims

**Situation**: Review states: "This strain cured my diabetes. I don't need insulin anymore. Everyone with diabetes should try this!"

**Concern**: Exaggerated medical claim that could be dangerous

**Policy**: Remove reviews with dangerous medical misinformation

**Analysis**:
- **Subjective Experience**: "This helped my anxiety" - OK
- **Exaggerated Claim**: "This cured my diabetes" - NOT OK
- **Dangerous Advice**: "Stop taking insulin" - DEFINITELY NOT OK

**Action**:
1. **Remove Review Immediately**:
   - Deletion reason: "Dangerous medical misinformation - claims to cure disease"
   - Document thoroughly

2. **Notify Patron** (optional):
   ```
   Dear [Patron],

   We've removed your review of [Strain Name] as it contained medical
   claims that could be dangerous if others acted on them.

   We support sharing personal experiences with cannabis, but we cannot
   allow claims that a product cures diseases or that people should
   stop taking prescribed medications.

   You're welcome to resubmit a review focusing on your personal
   experience without medical claims. For example:
   - "This helped me manage my symptoms"
   - "I felt more relaxed and experienced less pain"

   Please consult your doctor before making any changes to your
   medical treatment.

   Sincerely,
   [Library Staff]
   ```

3. **Report to Management** (if pattern detected):
   - If multiple reviews making dangerous claims, may indicate larger issue
   - Consider adding warning to submission form
   - Review moderation guidelines

**Example of Acceptable Medical Claim**:
> "I use cannabis for chronic pain management. This strain was effective for me - reduced my pain levels and improved sleep. It doesn't replace my other treatments but it helps. 4/5 stars."

### Scenario 4: Event Review from Staff Member Who Organized the Event

**Situation**: Event review submitted, but you notice the reviewer's email matches a staff member who organized the event.

**Conflict of Interest**: Staff reviewing their own events is not appropriate

**Process**:
1. **Verify Identity**:
   - Cross-reference email with staff directory
   - Confirm staff member was event organizer

2. **Check for Disclosure**:
   - Did review disclose staff affiliation?
   - Example: "As a library staff member, I really enjoyed..."
   - If disclosed, may be acceptable

3. **Decision**:
   - **If Disclosed**: Approve with note
   - **If Not Disclosed**: Reject with reason: "Conflict of interest - staff member reviewing own event"

4. **Contact Staff Member** (educate):
   ```
   Hi [Staff Member],

   I noticed you submitted a review for the event you organized.
   While we appreciate your enthusiasm, it creates a conflict of
   interest to review your own event.

   If you'd like to share feedback about the event, please do so
   through staff channels rather than public reviews.

   Thank you for understanding!
   [Your Name]
   ```

**Policy**:
- Staff may review events they did NOT organize
- Staff reviewing own events must disclose affiliation
- Recommend staff use other feedback channels for their own events

### Scenario 5: Patron Reports Review as "Unfair" or "Mean"

**Situation**: Patron emails: "Someone left a really mean review about the event I attended. It's unfair and should be removed."

**Common Complaint**: Patron disagrees with another patron's review

**Evaluation**:
1. **Read the Review**:
   - Does it violate policy? (personal attacks, profanity, etc.)
   - Is it harsh but fair criticism?
   - Is it constructive or just bashing?

2. **Determine If "Mean" Equals "Policy Violation"**:
   - **Mean but Fair**: "Event was poorly organized, started 20 minutes late, speaker was unprepared"
   - **Mean and Unfair**: "This event was run by incompetent idiots who don't know what they're doing"

**Decision**:
- **If Policy Violation**: Remove and explain to complainant
- **If Harsh But Fair**: Keep and explain why

**Response Template (Keeping Review)**:
```
Dear [Patron],

Thank you for bringing this review to our attention. I've reviewed
the content and while I understand it may seem harsh, it does not
violate our content policy.

Our review system allows patrons to share honest feedback, including
criticism, as long as it's expressed respectfully and doesn't attack
individuals personally.

The review in question provides specific feedback about the event
experience, which is valuable information for other patrons and for
us as we plan future events.

If you attended the event and had a different experience, we
encourage you to share your own review to provide a balanced perspective.

Sincerely,
[Your Name]
Library Staff
```

**Response Template (Removing Review)**:
```
Dear [Patron],

Thank you for reporting this review. After reviewing the content,
I agree it violates our policy on [personal attacks / respectful
communication / etc.].

The review has been removed and will no longer appear.

We appreciate you helping us maintain a respectful community.

Sincerely,
[Your Name]
Library Staff
```

### Scenario 6: Reviewing Deleted Reviews for Patterns (Monthly Audit)

**Situation**: It's the first Monday of the month, time for monthly deleted reviews audit.

**Purpose**:
- Ensure consistency in moderation
- Identify trends or issues
- Verify deletion reasons are appropriate
- Train staff on edge cases

**Process**:
1. **Pull Deletion Statistics**:
   - Access `/staff/moderation/deletion-stats`
   - Note total deletions for the month
   - Review top deletion reasons

2. **Export Deleted Reviews**:
   - Access `/staff/moderation/deleted-reviews`
   - Filter: Last 30 days
   - Export to CSV

3. **Analyze Data**:
   - **Volume**: Are deletions increasing or stable?
   - **Reasons**: What are most common reasons?
   - **Staff**: Is one person deleting more than others?
   - **Types**: Cannabis vs. Indie vs. Event reviews?

4. **Sample Review** (Quality Assurance):
   - Pull 10 random deleted reviews
   - Read original content (if preserved)
   - Read deletion reason
   - Assess: Was deletion appropriate?

5. **Document Findings**:
   ```
   Monthly Deletion Audit - February 2026

   Total Deletions: 42
   - Cannabis: 28
   - Indie: 14

   Top Reasons:
   1. User requested (18)
   2. Inappropriate language (8)
   3. Spam (6)
   4. Off-topic (5)
   5. Personal attack (3)
   6. Other (2)

   Deleted By:
   - Jane (Staff): 22
   - Bob (Admin): 12
   - Alice (Staff): 8

   Quality Assurance Sample (10 reviews):
   - Appropriate deletions: 9
   - Questionable deletions: 1 (see notes)

   Notes:
   - Review #12345 deleted as "off-topic" but seems relevant.
     Discuss with Jane for clarification.

   Recommendations:
   - Provide more examples of "off-topic" in guidelines
   - Consider adding "medical misinformation" as standard reason
   ```

6. **Team Discussion**:
   - Present findings at staff meeting
   - Discuss questionable cases
   - Update guidelines if needed
   - Recognize consistent, quality moderation

---

## Troubleshooting

### Issue: Cannot Delete Cannabis Review

**Symptoms**:
- Delete button grayed out or not visible
- Error message: "Failed to delete review"
- API returns 403 Forbidden

**Possible Causes**:
1. Insufficient permissions (not STAFF or ADMIN)
2. Session expired
3. Review already deleted
4. Database error

**Solutions**:
1. **Check Your Role**:
   - Verify you have STAFF or ADMIN role
   - Contact supervisor if role is incorrect

2. **Check Review Status**:
   - Review may already be deleted
   - Check deleted reviews dashboard
   - Look for `is_deleted = true` flag

3. **Re-Authenticate**:
   - Log out and back in
   - Clear browser cache
   - Try different browser

4. **API Direct Access** (if trained):
   ```bash
   curl -X DELETE "$BASE_URL/api/v1/cannabis/reviews/12345" \
     -H "Authorization: Bearer $STAFF_TOKEN" \
     -d '{"reason": "Test deletion"}'
   ```
   - Check error message for details

**Escalation**: Contact IT support if issue persists after troubleshooting

### Issue: Indie Review Deletion Fails with "Time Window Expired"

**Symptoms**:
- Error: "Author can only delete within 24 hours"
- DELETE request returns 403 Forbidden
- UI shows "Contact staff to delete"

**Cause**: Patron trying to delete review more than 24 hours after posting

**Solution**:
- **If Patron Contacting You**: You (as staff) can delete regardless of time
- **If Patron Self-Service**: Explain 24-hour policy, offer to delete for them

**Process**:
1. Verify patron is review author
2. Ask for deletion reason
3. Use staff credentials to delete (bypasses time restriction)
4. Confirm deletion with patron

**API as Staff** (no time restriction):
```bash
curl -X DELETE "$BASE_URL/api/v1/indie/borrows/12345/review" \
  -H "Authorization: Bearer $STAFF_TOKEN" \
  -d '{"reason": "User requested after 24-hour window"}'
```

### Issue: Deleted Reviews Dashboard Shows Wrong Count

**Symptoms**:
- Dashboard shows 42 deletions
- Export CSV shows 40 entries
- Numbers don't match

**Possible Causes**:
1. Pagination not configured correctly
2. Filter applied limiting results
3. Database query discrepancy
4. Restored reviews not accounted for

**Solutions**:
1. **Check Filters**:
   - Remove all filters (review type, date range)
   - Click "Show All"
   - Re-count

2. **Check Pagination**:
   - Increase "per page" to 200
   - Scroll through all pages
   - Verify total count at bottom

3. **Export All**:
   - Export full dataset to CSV
   - Count rows in spreadsheet
   - Compare to dashboard total

4. **API Verification**:
   ```bash
   curl -X GET "$BASE_URL/api/v1/staff/moderation/deleted-reviews?page_size=1000" \
     -H "Authorization: Bearer $STAFF_TOKEN"
   ```
   - Check `total` field in response

**If Discrepancy Persists**:
- Report to database admin
- Provide specific numbers and filters used
- May indicate data integrity issue

### Issue: Cannot Restore Deleted Indie Review

**Symptoms**:
- Restore button not visible or grayed out
- Error: "Failed to restore review"
- API returns 404 or 403

**Possible Causes**:
1. Insufficient permissions (only STAFF+ can restore)
2. Review was permanently deleted (hard delete, not soft)
3. Wrong borrow ID
4. Review was never deleted (already visible)

**Solutions**:
1. **Verify Review is Deleted**:
   - Check deleted reviews dashboard
   - Confirm `is_review_deleted = true`
   - Note the borrow ID

2. **Verify Your Permissions**:
   - Must be STAFF, ADMIN, or SUPER_ADMIN
   - PATRON cannot restore

3. **Use Correct API Endpoint**:
   ```bash
   curl -X POST "$BASE_URL/api/v1/indie/borrows/12345/review/restore" \
     -H "Authorization: Bearer $STAFF_TOKEN" \
     -d '{"restore_reason": "Deleted by mistake"}'
   ```

4. **Check for Hard Delete**:
   - If review was permanently deleted (not soft delete), cannot restore
   - Verify in database if access available
   - If hard deleted, data is lost

**Escalation**: Database admin can check deletion type and restore from backup if needed

---

## Best Practices

### Daily Review Management Routine

**Morning Check** (10-15 minutes):
1. Log in to staff portal
2. Check event review moderation queue (PENDING count)
3. Review any flagged reviews from past 24 hours
4. Check for patron complaints or inquiries
5. Quick scan of recent deletions (any patterns?)

**Afternoon Check** (10 minutes):
1. Process remaining pending event reviews
2. Respond to any review-related emails
3. Document any moderation decisions
4. Update notes for difficult cases

**Weekly Review** (30 minutes, Monday):
1. Review 7-day deletion statistics
2. Check for trends or patterns
3. Sample 5 deleted reviews for quality assurance
4. Update moderation guidelines if needed
5. Communicate findings to team

**Monthly Audit** (1-2 hours, first Monday):
1. Generate monthly deletion report
2. Analyze statistics (volume, reasons, staff activity)
3. Sample 10-20 deleted reviews for QA
4. Identify training opportunities
5. Present findings at staff meeting
6. Update documentation

### Communication Best Practices

**When Communicating with Patrons**:
1. **Be Professional**: Even when patron is upset
2. **Be Empathetic**: Understand their perspective
3. **Be Clear**: Explain policy simply
4. **Be Prompt**: Respond within 24 hours
5. **Be Consistent**: Apply rules equally

**Email Template for Review Deletion Notification**:
```
Subject: Review Removal Notification

Dear [Patron Name],

We're writing to inform you that your review of [Resource Name] has
been removed from our website.

Reason: [Specific reason]

Our review policy prohibits [specific policy violated]. We want to
maintain a constructive and respectful community for all patrons.

You're welcome to submit a new review that follows our guidelines:
[Link to review policy]

If you have questions about this decision, please contact us at
[email] or [phone].

Sincerely,
[Library Name] Review Team
```

**Email Template for Review Restoration**:
```
Subject: Review Restored

Dear [Patron Name],

Good news! Your review of [Resource Name] has been restored to our website.

We reviewed the deletion and determined [brief explanation of why
it was restored, e.g., "it was removed in error" or "the issue has
been resolved"].

Your review is now visible to other patrons.

Thank you for your patience.

Sincerely,
[Library Name] Review Team
```

### Documentation Standards

**Every Deletion Should Be Documented**:
1. **Date and time** (automatic)
2. **Review ID** (automatic)
3. **Resource ID** (automatic)
4. **Deleted by** (automatic - your staff ID)
5. **Deletion reason** (required - your input)

**Deletion Reason Best Practices**:
- Be specific: "Profanity" not just "Policy violation"
- Include context if unusual: "Spam - promoting external cannabis dispensary"
- Use standard categories for consistency
- Add notes for edge cases

**Weekly Documentation Review**:
- Review your deletion reasons from past week
- Are they clear and consistent?
- Would another staff member understand them?
- Update if needed for clarity

### Team Collaboration

**Consistency is Key**:
- Attend team moderation meetings
- Discuss difficult cases with colleagues
- Share edge case examples
- Update guidelines based on team consensus

**When in Doubt**:
- Ask another moderator for second opinion
- Escalate to supervisor if unclear
- Document the uncertainty and decision
- Add case to training materials

**Knowledge Sharing**:
- Share interesting moderation cases (anonymized)
- Contribute to FAQ updates
- Suggest guideline improvements
- Mentor new moderators

---

## Escalation Contacts

### Level 1: Peer Moderators

**When to Use**: Quick second opinion, standard moderation questions

**Contact**: Other staff moderators
- Staff chat channel: `#moderation`
- Email: `moderation-team@library.example.com`

### Level 2: Moderation Lead / Supervisor

**When to Use**:
- Policy interpretation needed
- Controversial moderation decision
- Patron complaint about moderation
- Pattern of policy violations

**Contact**:
- **Name**: Sarah Johnson (example)
- **Email**: `moderation-lead@library.example.com`
- **Phone**: (555) 123-4550
- **Hours**: Monday-Friday, 9am-6pm

**Response Time**: Within 4 hours during business hours

### Level 3: Content Manager / Department Head

**When to Use**:
- Legal concerns (defamation, threats)
- Major policy violations
- Pattern of abuse by user
- Media attention or public complaint
- Resource allocation needs

**Contact**:
- **Email**: `content-manager@library.example.com`
- **Phone**: (555) 123-4560

**Response Time**: Same day for urgent issues

### Level 4: Library Director / Legal

**When to Use**:
- Legal threats or action
- Law enforcement request
- Major public relations issue
- Regulatory concern

**Contact**:
- **Library Director**: `director@library.example.com`, (555) 123-4500
- **Legal Counsel**: `legal@library.example.com`, (555) 123-4530

---

## Training Completion Checklist

Before moderating reviews independently, ensure you have:

- [ ] Read this training guide completely
- [ ] Read STAFF_TRAINING_EVENT_MODERATION.md
- [ ] Reviewed library content policy and community guidelines
- [ ] Completed hands-on moderation practice (10+ reviews with supervisor)
- [ ] Understand deletion procedures and authorization
- [ ] Know how to view deleted reviews dashboard
- [ ] Know how to generate deletion statistics
- [ ] Understand restoration process (indie reviews)
- [ ] Know escalation procedures
- [ ] Have access to moderation tools
- [ ] Saved escalation contact information

**Supervisor Approval**:

- Staff Name: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_
- Supervisor Name: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_
- Date Completed: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_
- Supervisor Signature: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_

---

**Document Version**: 1.0
**Effective Date**: 2026-02-01
**Next Review**: 2026-05-01
**Maintained By**: Content Moderation Team

For questions about this training guide, contact: `moderation-lead@library.example.com`
