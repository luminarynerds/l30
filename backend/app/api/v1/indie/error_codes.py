"""Structured error codes for the indie API endpoints."""

ERROR_CODES: dict[str, str] = {
    # Common
    "EBOOK_NOT_FOUND": "Ebook not found",
    "AUTHOR_NOT_FOUND": "Author not found",
    "NOT_FOUND": "Not found",
    "SERVICE_UNAVAILABLE": "Indie ebook service temporarily unavailable",

    # Auth / access
    "ADMIN_REQUIRED": "Admin access required for vault management",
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
}


def error_detail(code: str) -> dict:
    """Return a structured error detail dict for use in HTTPException."""
    return {"code": code, "message": ERROR_CODES[code]}
