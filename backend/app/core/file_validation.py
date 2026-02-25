"""File upload validation utilities.

Provides magic-byte validation and file size enforcement for all upload
endpoints.  This module is the single source of truth for allowed file
types across the application.
"""
import logging
import os
from typing import Optional

logger = logging.getLogger(__name__)

# Magic byte signatures for allowed file types
ALLOWED_SIGNATURES = {
    b'%PDF': 'application/pdf',
    b'PK\x03\x04': 'application/epub+zip',  # EPUB (ZIP-based)
    b'\x89PNG': 'image/png',
    b'\xff\xd8\xff': 'image/jpeg',
    b'GIF87a': 'image/gif',
    b'GIF89a': 'image/gif',
    b'RIFF': 'image/webp',  # WebP (need to also check for WEBP after RIFF)
}

# Maximum file sizes by category (in bytes)
MAX_FILE_SIZES = {
    'manuscript': 50 * 1024 * 1024,    # 50MB for PDFs/EPUBs
    'image': 10 * 1024 * 1024,          # 10MB for images
    'document': 25 * 1024 * 1024,        # 25MB for general documents
    'default': 10 * 1024 * 1024,         # 10MB default
}

ALLOWED_EXTENSIONS = {
    '.pdf', '.epub', '.mobi',
    '.png', '.jpg', '.jpeg', '.gif', '.webp',
}


def validate_file_type(content_start: bytes, filename: str) -> Optional[str]:
    """Validate file type by magic bytes and extension.

    Args:
        content_start: First 16+ bytes of the file
        filename: Original filename for extension check

    Returns:
        Detected MIME type if valid, None if file type is not allowed
    """
    # Check extension
    ext = os.path.splitext(filename)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        logger.warning(f"Rejected file with disallowed extension: {ext}")
        return None

    # Check magic bytes
    for signature, mime_type in ALLOWED_SIGNATURES.items():
        if content_start.startswith(signature):
            return mime_type

    logger.warning(
        f"Rejected file {filename}: magic bytes don't match any allowed type"
    )
    return None


def validate_file_size(size: int, category: str = 'default') -> bool:
    """Validate file size against category limit.

    Args:
        size: File size in bytes
        category: Size category ('manuscript', 'image', 'document', 'default')

    Returns:
        True if file size is within limits
    """
    max_size = MAX_FILE_SIZES.get(category, MAX_FILE_SIZES['default'])
    if size > max_size:
        logger.warning(
            f"Rejected file: size {size} exceeds {category} limit of {max_size}"
        )
        return False
    return True
