"""Structured error codes for the indie API endpoints."""

# Pagination defaults
PAGE_DEFAULT = 1
PAGE_SIZE_DEFAULT = 20
PAGE_SIZE_MAX = 100
FEED_SIZE_MAX = 50

# Quality thresholds
MIN_FEATURED_RATINGS = 3
MIN_HIGHLY_RATED_RATINGS = 5
MIN_HIGHLY_RATED_SCORE = 4.0
MIN_AI_QUALITY_SCORE = 85

ERROR_CODES: dict[str, str] = {
    # Common
    "EBOOK_NOT_FOUND": "Ebook not found",
    "AUTHOR_NOT_FOUND": "Author not found",
    "NOT_FOUND": "Not found",
    "SERVICE_UNAVAILABLE": "Indie ebook service temporarily unavailable",

    # Auth / access
    "ADMIN_REQUIRED": "Admin access required",
    "STAFF_REQUIRED": "Staff access required",
    "NOT_AUTHORIZED": "Not authorized",

    # Vault
    "ORDER_NOT_FOUND": "Order not found",
    "CARD_NOT_FOUND": "Card not found",
    "CARD_NOT_LOADED": "Card was not loaded after approval",

    # Lending
    "BORROW_NOT_FOUND": "Borrow not found",
    "INVALID_ACCESS_TOKEN": "Invalid access token",
    "ALREADY_ON_WAITLIST": "Already on waitlist",

    # Reviews
    "NO_REVIEW": "No review found for this borrow",
    "REVIEW_DELETE_WINDOW_EXPIRED": "Reviews can only be deleted within 24 hours of posting",
    "REVIEW_NOT_DELETED": "Review is not deleted",
    "NOT_AUTHORIZED_DELETE_REVIEW": "Not authorized to delete this review",

    # Downloads
    "BORROW_EXPIRED": "Borrow has expired or been returned",
    "DOWNLOAD_LIMIT_REACHED": "Download limit reached",
    "FILE_NOT_FOUND": "File not found",
    "FILE_NOT_ON_SERVER": "File not found on server",

    # Catalog
    "VALIDATION_ERROR": "Validation error",

    # Identity Verification
    "EVIDENCE_NOT_FOUND": "Identity evidence not found",
    "EVIDENCE_NOT_PENDING": "Evidence is not in pending status",
    "EVIDENCE_FILE_DELETED": "Evidence file has been deleted (past retention)",
    "EVIDENCE_RATE_LIMIT": "Too many evidence submissions. Try again tomorrow",
    "EVIDENCE_FILE_REQUIRED": "File upload required for government ID evidence",
    "EVIDENCE_URL_REQUIRED": "URL required for social profile or publication link evidence",
    "EVIDENCE_INVALID_FILE_TYPE": "Invalid file type. Allowed: JPEG, PNG, PDF",
    "EVIDENCE_FILE_TOO_LARGE": "File exceeds maximum size limit",
    "INVALID_REVIEW_DECISION": "Invalid review decision. Use: approved, rejected, or additional_needed",
    "AUTHOR_NOT_REGISTERED": "You must register as an indie author first",

    # Watermark / Social DRM
    "WATERMARK_NOT_FOUND": "No watermark found in file or watermark not in database",
    "WATERMARK_FAILED": "Failed to apply watermark to file",

    # DMCA
    "DMCA_NOTICE_NOT_FOUND": "DMCA notice not found",
    "DMCA_COUNTER_NOT_ELIGIBLE": "Counter-notice not available for this notice",
    "DMCA_WAITING_PERIOD": "Counter-notice waiting period has not expired",

    # Print-on-Demand
    "POD_CONFIG_NOT_FOUND": "POD configuration not found",
    "POD_NOT_AVAILABLE": "Print-on-demand not available for this title",
    "POD_ORDER_NOT_FOUND": "POD order not found",
    "POD_PAGE_COUNT_REQUIRED": "Page count required for cost estimate",
    "LULU_UNAVAILABLE": "Print service temporarily unavailable",

    # Download Tracking
    "ANOMALY_NOT_FOUND": "Download anomaly not found",

    # Accessibility
    "ACCESSIBILITY_CHECK_FAILED": "Accessibility check failed",
    "ACCESSIBILITY_NOT_AVAILABLE": "Accessibility report not available",

    # Discovery / Not Found
    "INVALID_SLUG": "Invalid slug format",
    "BOOK_NOT_FOUND": "Book not found",
    "COLLECTION_NOT_FOUND": "Collection not found",
    "LIST_NOT_FOUND": "Reading list not found",
    "ITEM_NOT_FOUND": "Item not found",
    "PAYOUT_NOT_FOUND": "Payout not found",
    "CATALOG_ITEM_NOT_FOUND": "Catalog item not found",

    # Validation
    "INVALID_DECISION": "Invalid decision",
    "NO_UPDATES": "No updates provided",
    "NO_SETTINGS_TO_UPDATE": "No settings to update",
    "ALREADY_REGISTERED": "You are already registered as an author",
    "EBOOK_IN_LIST": "Ebook already in list",
    "EBOOK_NOT_IN_LIST": "Ebook not in list",
    "NO_FIELDS_TO_UPDATE": "No fields to update",

    # MARC
    "EBOOK_NOT_APPROVED": "Only approved ebooks can be cataloged",
    "EBOOK_NOT_EXPORTABLE": "Only approved ebooks can be exported",
    "NO_APPROVED_EBOOKS": "No approved ebooks found for the given IDs",
    "BATCH_UPDATE_FAILED": "Batch update failed",

    # Preorder
    "PREORDER_NOT_FOUND": "No preorder entry exists for this ebook",
    "ALREADY_HAS_CATALOG_ENTRY": "This ebook already has a catalog entry",
    "NOT_AVAILABLE_FOR_PREORDER": "This ebook is not available for preorder holds",
    "DUPLICATE_HOLD": "You already have a hold on this item",

    # Procurement
    "LIBERLIBRARY_UNAVAILABLE": "LiberLibrary unavailable",
    "PROCUREMENT_ERROR": "Error fetching data from LiberLibrary",
    "INVALID_COPY_COUNT": "Copies must be between 1 and 10",

    # Tax
    "INVALID_TAX_ID_TYPE": "Invalid tax ID type",
    "TAX_ID_NOT_VERIFIED": "Tax ID must be verified before signing W-9",
    "STAFF_ONLY": "Only staff can perform this action",

    # Author Dashboard
    "INVALID_MIN_PAYOUT": "Minimum payout must be at least $1.00",

    # Author Applications
    "APPLICATION_NOT_FOUND": "Author application not found",
    "NO_APPLICATION": "No application found",
    "MANUSCRIPT_FILENAME_REQUIRED": "Manuscript filename is required",
    "MANUSCRIPT_EMPTY": "Manuscript file is empty",
    "NO_MANUSCRIPT": "No manuscript on file",
    "MANUSCRIPT_FILE_MISSING": "Manuscript file not found on disk",
    "AGREEMENT_REQUIRED": "You must accept the author agreement to apply",
    "APPLICATION_EXISTS": "You already have an application or author profile",
    "RESUBMIT_NOT_ALLOWED": "Resubmission is only allowed when your application has been deferred",
    "RESUBMIT_NO_CHANGES": "Resubmission must include at least one change (statement, title, or manuscript)",
    "CALL_NOTES_NOT_ALLOWED": "Call notes can only be recorded for scheduled calls",
    "NO_SHOW_NOT_ALLOWED": "No-show can only be marked for scheduled calls",
    "CHECKLIST_APPROVE_FAIL": "All checklist items must pass to approve",
    "CHECKLIST_DEFER_FAIL": "At least one checklist item must fail to defer",

    # Content Management
    "AUTHOR_NOT_VERIFIED": "Your author account must be verified to perform this action",
    "VERIFIED_AUTHOR_REQUIRED": "Verified indie author account required",
    "EBOOK_NOT_EDITABLE": "Cannot edit ebook in current status",
    "INVALID_FILE_TYPE": "File type not allowed. Accepted types: PDF, EPUB, MOBI, PNG, JPEG, GIF, WebP",
    "VIRUS_SCAN_UNAVAILABLE": "Virus scanning service is unavailable. Please try again later.",
    "EBOOK_NOT_SUBMITTABLE": "Ebook is not in a submittable state",
    "EBOOK_FILE_REQUIRED": "Please upload the ebook file before submitting",
    "EBOOK_NOT_UNPUBLISHABLE": "Only published ebooks can be unpublished",
    "VERSION_NOT_FOUND": "Version not found",
    "EBOOK_NOT_REVERTABLE": "Cannot revert ebook in current status",
    "EBOOK_NOT_OWNED": "Ebook not found or not owned by author",

    # Author Updates
    "UPDATE_NOT_FOUND": "Update not found",
    "UPDATE_TYPE_NOT_FOUND": "Update type not found",
    "INVALID_UPDATE_TYPE": "Invalid or inactive update type",
    "LINKED_EBOOK_NOT_FOUND": "Linked ebook not found or not yours",
    "LINKED_EVENT_NOT_FOUND": "Linked event not found",
    "UPDATE_NOT_EDITABLE": "Cannot edit a published, approved update",
    "UPDATE_ALREADY_PUBLISHED": "Update is already published or pending",
    "UPDATE_ALREADY_APPROVED": "Update is already approved",
    "UPDATE_NOT_PUBLISHED": "Update not found or not published",

    # Analytics / Reports
    "PERFORMANCE_NOT_FOUND": "Performance data not found",
    "REPORT_NOT_FOUND": "Report not found",
    "REPORT_NOT_READY": "Report not ready for download",
    "REPORT_FILE_MISSING": "Report file not found",
    "RECOMMENDATION_NOT_FOUND": "Recommendation not found",

    # Editorial
    "FEATURE_NOT_FOUND": "Feature not found",
    "FEATURE_TYPE_NOT_FOUND": "Feature type not found",
    "INVALID_FEATURE_TYPE": "Invalid feature type",

    # Engagement / Social
    "ALREADY_FOLLOWING": "Already following this author",
    "NOT_FOLLOWING": "Not following this author",
    "NOT_YOUR_LIST": "Not your reading list",
    "SHARED_LIST_NOT_FOUND": "Shared list not found",

    # Staff Author Lists
    "AUTHOR_LIST_NOT_FOUND": "Author list not found",
    "VERIFIED_AUTHOR_NOT_FOUND": "Verified author not found",
    "AUTHOR_ALREADY_IN_LIST": "Author already in this list",
    "AUTHOR_NOT_IN_LIST": "Author not in this list",
    "SLUG_CONFLICT": "Slug conflict",
    "OWN_LIST_ONLY_EDIT": "You can only edit your own lists",
    "OWN_LIST_ONLY_DELETE": "You can only delete your own lists",

    # Webhooks
    "MISSING_WEBHOOK_SIGNATURE": "Missing webhook signature",
    "INVALID_WEBHOOK_SIGNATURE": "Invalid webhook signature",
    "MISSING_STRIPE_SIGNATURE": "Missing Stripe signature",

    # DMCA
    "DMCA_STRIKE_NOT_AUTHORIZED": "Not authorized to view strike history",
}


def error_detail(code: str) -> dict:
    """Return a structured error detail dict for use in HTTPException."""
    return {"code": code, "message": ERROR_CODES[code]}
