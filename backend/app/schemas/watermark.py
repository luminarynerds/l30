# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Pydantic schemas for watermark / social DRM."""
from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class WatermarkTraceResponse(BaseModel):
    watermark_id: str
    patron_hash: str
    library_id: Optional[str] = None
    borrow_id: int
    ebook_id: int
    ebook_title: str = ""
    user_id: int
    user_email: Optional[str] = None
    borrow_timestamp: datetime
    file_format: str
    file_sha256: str

    model_config = {"from_attributes": True}
