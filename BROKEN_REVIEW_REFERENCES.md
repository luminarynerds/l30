# Broken IndieEbookReview References

## Overview
Four utility scripts reference `IndieEbookReview`, which no longer exists. These will crash at runtime if executed.

---

## 1. `/opt/lsc/backend/add_sample_reviews.py`

**Purpose**: Demo script to populate sample reviews for testing

**Errors**: 8 references to non-existent model

### Problem Lines

| Line | Code | Issue |
|------|------|-------|
| 12 | `from app.models.indie_author import IndieEbook, IndieEbookReview, EbookSubmissionStatus` | Import fails |
| 144 | `select(IndieEbookReview).where(IndieEbookReview.ebook_id == ebook.id)` | Class doesn't exist |
| 189 | `review = IndieEbookReview(` | Cannot instantiate |
| 207 | `select(IndieEbookReview).where(IndieEbookReview.ebook_id == ebook.id)` | Query fails |

### What It Tries to Do
```python
# Create review objects with these fields (which no longer map anywhere):
review = IndieEbookReview(
    ebook_id=ebook.id,
    user_id=user.id,
    rating=rating,                    # 1-5
    review_text=review_text,          # Full text
    helpful_count=helpful_count,      # Vote count
    unhelpful_count=unhelpful_count,  # Vote count
    is_approved=True,
    created_at=created_at
)
```

### Fix Options
1. **Delete it** - It's only for testing
2. **Convert to create test data via API** - Use endpoints instead
3. **Rename to `.bak`** - Archive it

**Recommendation**: DELETE (not production code)

---

## 2. `/opt/lsc/backend/query_reviews.py`

**Purpose**: Demo script to query and display ebook reviews

**Errors**: 4 references to non-existent model

### Problem Lines

| Line | Code | Issue |
|------|------|-------|
| 10 | `from app.models.indie_author import IndieEbook, IndieEbookReview, EbookSubmissionStatus` | Import fails |
| 42 | `select(IndieEbookReview)` | Class doesn't exist |
| 43 | `.where(IndieEbookReview.ebook_id == ebook.id)` | Query fails |
| 44 | `.order_by(IndieEbookReview.created_at.desc())` | Column doesn't exist |

### What It Tries to Do
```python
# Fetch reviews for approved ebooks and display them
result = await session.execute(
    select(IndieEbookReview)
    .where(IndieEbookReview.ebook_id == ebook.id)
    .order_by(IndieEbookReview.created_at.desc())
)
reviews = result.scalars().all()
```

### Fix Options
1. **Delete it** - Demo/debugging code only
2. **Rewrite to use API** - Call `/api/v1/indie/public/book/{slug}/reviews` instead

**Recommendation**: DELETE

---

## 3. `/opt/lsc/backend/show_all_reviews_summary.py`

**Purpose**: Demo script to show summary of all ebook reviews

**Errors**: 2 references to non-existent model

### Problem Lines

| Line | Code | Issue |
|------|------|-------|
| 7 | `from app.models.indie_author import IndieEbook, IndieEbookReview, EbookSubmissionStatus` | Import fails |
| (N/A) | Model imported but not used directly - error is just on import | Script won't even load |

### What It Tries to Do
```python
# Display table of all books with their review stats
# Imports IndieEbookReview but doesn't actually query it
# (Just shows aggregated stats from IndieEbook model)
```

### Fix Options
1. **Delete it** - Not actually using the model in logic
2. **Remove the import** - Works without IndieEbookReview

**Recommendation**: DELETE (confusing code)

---

## 4. `/opt/lsc/backend/show_quantum_dreams.py`

**Purpose**: Demo script to show reviews for specific book "Quantum Dreams"

**Errors**: 3 references to non-existent model

### Problem Lines

| Line | Code | Issue |
|------|------|-------|
| 7 | `from app.models.indie_author import IndieEbook, IndieEbookReview` | Import fails |
| 30 | `select(IndieEbookReview)` | Class doesn't exist |
| 31-32 | `.where(IndieEbookReview.ebook_id == ebook.id)` `.order_by(IndieEbookReview.rating.desc())` | Query fails |

### What It Tries to Do
```python
# Find book titled "Quantum Dreams"
# Display all its reviews sorted by rating (highest first)
# Show reviewer name, rating, helpful votes, text preview
```

### Sample Output (if it worked)
```
EBOOK: Quantum Dreams
Genre: Science Fiction
Average Rating: 4.5 stars
Total Reviews: 12
────────────────────────────────────────────────────────────────────────
1. ⭐⭐⭐⭐⭐ (5/5)
   By: Alice Smith
   Date: 2026-01-27
   Review: Absolutely loved this book! The world-building was...
   Helpful: 8

2. ⭐⭐⭐⭐ (4/5)
   By: Bob Jones
   Date: 2026-01-26
   Review: Really enjoyed it, though the pacing was a bit fast
   Helpful: 3
```

### Fix Options
1. **Delete it** - Demo code
2. **Rewrite for ratings only** - Query IndieEbookBorrow instead
3. **Archive it** - Save as `.example` for future reference

**Recommendation**: DELETE

---

## Consolidated Fix Actions

### Quick Cleanup (Recommended)
```bash
# Delete all 4 broken scripts
rm /opt/lsc/backend/add_sample_reviews.py
rm /opt/lsc/backend/query_reviews.py
rm /opt/lsc/backend/show_all_reviews_summary.py
rm /opt/lsc/backend/show_quantum_dreams.py

# Clean done!
```

### Alternative: Archive for Reference
```bash
# Back them up in case they're useful later
mkdir -p /opt/lsc/backend/archived_scripts
mv /opt/lsc/backend/add_sample_reviews.py /opt/lsc/backend/archived_scripts/
mv /opt/lsc/backend/query_reviews.py /opt/lsc/backend/archived_scripts/
mv /opt/lsc/backend/show_all_reviews_summary.py /opt/lsc/backend/archived_scripts/
mv /opt/lsc/backend/show_quantum_dreams.py /opt/lsc/backend/archived_scripts/
```

---

## Verification Checklist

- [ ] Confirmed all 4 scripts reference non-existent `IndieEbookReview`
- [ ] Confirmed deletion won't affect production (no imports in app code)
- [ ] Confirmed they're only demo/debugging scripts
- [ ] Decision made on feature restoration (if needed)
- [ ] Cleanup performed

---

## Impact Analysis

**If not cleaned up**:
- ✗ Scripts will crash if anyone runs them
- ✗ Confusion about what reviews feature is doing
- ✗ Technical debt
- ✓ No runtime impact (they're not imported by main app)

**If cleaned up**:
- ✓ Cleaner codebase
- ✓ No confusing broken references
- ✓ Clear intent (reviews feature is disabled)
- ✓ Removes maintenance burden

---

## Recommendation

**Action**: DELETE all 4 scripts

**Rationale**:
1. They're demo/testing code only
2. None are imported by production code
3. They reference a model that will never exist again (unless fully restored)
4. Restoration would create brand new scripts anyway
5. Keeping them is just technical debt

**Time to implement**: < 5 minutes

---

Generated: January 28, 2026
Status: Ready for cleanup
