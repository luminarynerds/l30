"""
Positivity Hub Schemas
Pydantic schemas for positivity API endpoints
"""
from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field


class PositivityEntryCreate(BaseModel):
    """Create a positivity entry"""
    entry_type: str = Field(..., description="Type of positivity entry")
    text: str = Field(..., min_length=1, max_length=5000, description="Entry text content")


class PositivityEntryUpdate(BaseModel):
    """Update a positivity entry"""
    entry_type: Optional[str] = None
    text: Optional[str] = Field(None, min_length=1, max_length=5000)


class PositivityEntryResponse(BaseModel):
    """Response for a positivity entry"""
    id: int
    entry_type: str
    text: str
    created_at: datetime
    updated_at: datetime
    created_by_name: Optional[str] = None

    model_config = {"from_attributes": True}


class PositivityEntriesListResponse(BaseModel):
    """Response for listing positivity entries"""
    entries: List[PositivityEntryResponse]
    total: int
    page: int
    per_page: int
    pages: int


class PositivityDigestResponse(BaseModel):
    """Monthly positivity digest"""
    feedback: int = 0
    win: int = 0
    program: int = 0
    thank_you: int = 0
    compliment: int = 0
    story: int = 0
    appreciation: int = 0
    total: int = 0
