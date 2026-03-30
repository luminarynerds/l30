"""
Pydantic schemas for Comic & Graphic Novel Cataloging models
"""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict


# ============================================================================
# Comic Series Schemas
# ============================================================================


class ComicSeriesCreate(BaseModel):
    """Create a new comic series"""

    title: str
    sort_title: Optional[str] = None
    description: Optional[str] = None
    publisher: str
    publisher_imprint: Optional[str] = None
    original_language: str = "English"
    comic_format: str = "single_issue"
    is_ongoing: bool = True
    first_publication_year: Optional[int] = None
    last_publication_year: Optional[int] = None
    total_issues_published: Optional[int] = None
    total_volumes: Optional[int] = None
    genres: Optional[list[str]] = None
    characters: Optional[list[str]] = None
    is_crossover_series: bool = False
    cover_image_url: Optional[str] = None
    series_logo_url: Optional[str] = None


class ComicSeriesUpdate(BaseModel):
    """Update a comic series"""

    title: Optional[str] = None
    sort_title: Optional[str] = None
    description: Optional[str] = None
    publisher: Optional[str] = None
    publisher_imprint: Optional[str] = None
    original_language: Optional[str] = None
    comic_format: Optional[str] = None
    is_ongoing: Optional[bool] = None
    first_publication_year: Optional[int] = None
    last_publication_year: Optional[int] = None
    total_issues_published: Optional[int] = None
    total_volumes: Optional[int] = None
    genres: Optional[list[str]] = None
    characters: Optional[list[str]] = None
    is_crossover_series: Optional[bool] = None
    cover_image_url: Optional[str] = None
    series_logo_url: Optional[str] = None


class ComicSeriesResponse(BaseModel):
    """Response model for comic series"""

    id: int
    title: str
    sort_title: Optional[str]
    description: Optional[str]
    publisher: str
    publisher_imprint: Optional[str]
    original_language: str
    comic_format: str
    is_ongoing: bool
    first_publication_year: Optional[int]
    last_publication_year: Optional[int]
    total_issues_published: Optional[int]
    total_volumes: Optional[int]
    genres: Optional[list[str]]
    characters: Optional[list[str]]
    is_crossover_series: bool
    cover_image_url: Optional[str]
    series_logo_url: Optional[str]
    created_at: datetime | None = None
    updated_at: Optional[datetime]

    model_config = ConfigDict(from_attributes=True)


# ============================================================================
# Comic Issue Schemas
# ============================================================================


class ComicIssueCreate(BaseModel):
    """Create a new comic issue"""

    series_id: int
    catalog_item_id: int
    issue_number: str
    variant_designation: Optional[str] = None
    issue_title: Optional[str] = None
    is_annual: bool = False
    is_special: bool = False
    volume_number: Optional[int] = None
    collected_issues: Optional[list[str]] = None
    publication_date: Optional[datetime] = None
    cover_date: Optional[str] = None
    isbn: Optional[str] = None
    upc_code: Optional[str] = None
    story_synopsis: Optional[str] = None
    story_arcs_involved: Optional[list[str]] = None
    writers: Optional[list[str]] = None
    artists: Optional[list[str]] = None
    colorists: Optional[list[str]] = None
    letterers: Optional[list[str]] = None
    editor: Optional[str] = None
    page_count: Optional[int] = None
    is_color: Optional[bool] = None
    content_warnings: Optional[list[str]] = None
    rating: Optional[str] = None
    parental_advisory: Optional[str] = None
    has_variant_covers: bool = False
    first_appearance_characters: Optional[list[str]] = None
    guest_stars: Optional[list[str]] = None
    is_part_of_crossover: bool = False
    crossover_event: Optional[str] = None


class ComicIssueUpdate(BaseModel):
    """Update a comic issue"""

    issue_number: Optional[str] = None
    variant_designation: Optional[str] = None
    issue_title: Optional[str] = None
    is_annual: Optional[bool] = None
    is_special: Optional[bool] = None
    volume_number: Optional[int] = None
    collected_issues: Optional[list[str]] = None
    publication_date: Optional[datetime] = None
    cover_date: Optional[str] = None
    isbn: Optional[str] = None
    upc_code: Optional[str] = None
    story_synopsis: Optional[str] = None
    story_arcs_involved: Optional[list[str]] = None
    writers: Optional[list[str]] = None
    artists: Optional[list[str]] = None
    colorists: Optional[list[str]] = None
    letterers: Optional[list[str]] = None
    editor: Optional[str] = None
    page_count: Optional[int] = None
    is_color: Optional[bool] = None
    content_warnings: Optional[list[str]] = None
    rating: Optional[str] = None
    parental_advisory: Optional[str] = None
    has_variant_covers: Optional[bool] = None
    first_appearance_characters: Optional[list[str]] = None
    guest_stars: Optional[list[str]] = None
    is_part_of_crossover: Optional[bool] = None
    crossover_event: Optional[str] = None


class ComicIssueResponse(BaseModel):
    """Response model for comic issue"""

    id: int
    series_id: int
    catalog_item_id: int
    issue_number: str
    variant_designation: Optional[str]
    issue_title: Optional[str]
    is_annual: bool
    is_special: bool
    volume_number: Optional[int]
    collected_issues: Optional[list[str]]
    publication_date: Optional[datetime]
    cover_date: Optional[str]
    isbn: Optional[str]
    upc_code: Optional[str]
    story_synopsis: Optional[str]
    story_arcs_involved: Optional[list[str]]
    writers: Optional[list[str]]
    artists: Optional[list[str]]
    colorists: Optional[list[str]]
    letterers: Optional[list[str]]
    editor: Optional[str]
    page_count: Optional[int]
    is_color: Optional[bool]
    content_warnings: Optional[list[str]]
    rating: Optional[str]
    parental_advisory: Optional[str]
    has_variant_covers: bool
    first_appearance_characters: Optional[list[str]]
    guest_stars: Optional[list[str]]
    is_part_of_crossover: bool
    crossover_event: Optional[str]
    created_at: datetime | None = None
    updated_at: Optional[datetime]

    model_config = ConfigDict(from_attributes=True)


# ============================================================================
# Variant Cover Schemas
# ============================================================================


class VariantCoverCreate(BaseModel):
    """Create a new variant cover"""

    issue_id: int
    variant_type: str
    variant_name: Optional[str] = None
    cover_artist: Optional[str] = None
    print_run: Optional[str] = None
    retailer_exclusive: Optional[str] = None
    production_notes: Optional[str] = None
    cover_image_url: Optional[str] = None
    thumbnail_url: Optional[str] = None


class VariantCoverResponse(BaseModel):
    """Response model for variant cover"""

    id: int
    issue_id: int
    variant_type: str
    variant_name: Optional[str]
    cover_artist: Optional[str]
    print_run: Optional[str]
    retailer_exclusive: Optional[str]
    production_notes: Optional[str]
    cover_image_url: Optional[str]
    thumbnail_url: Optional[str]
    created_at: datetime | None = None
    model_config = ConfigDict(from_attributes=True)


# ============================================================================
# Creator Schemas
# ============================================================================


class ComicIssueCreatorCreate(BaseModel):
    """Create a comic issue creator relationship"""

    issue_id: int
    creator_name: str
    creator_role: str
    display_order: Optional[int] = None
    creator_authority_id: Optional[str] = None
    creator_authority_source: Optional[str] = None


class ComicIssueCreatorResponse(BaseModel):
    """Response model for comic issue creator"""

    id: int
    issue_id: int
    creator_name: str
    creator_role: str
    display_order: Optional[int]
    creator_authority_id: Optional[str]
    creator_authority_source: Optional[str]
    created_at: datetime | None = None
    model_config = ConfigDict(from_attributes=True)


# ============================================================================
# Story Arc Schemas
# ============================================================================


class StoryArcCreate(BaseModel):
    """Create a new story arc"""

    series_id: int
    arc_title: str
    description: Optional[str] = None
    is_crossover: bool = False
    crossover_event_name: Optional[str] = None
    related_series: Optional[list[str]] = None
    start_issue_number: Optional[str] = None
    end_issue_number: Optional[str] = None
    issue_count: Optional[int] = None
    start_publication_date: Optional[datetime] = None
    end_publication_date: Optional[datetime] = None
    sequence_number: Optional[int] = None
    is_prequel: bool = False
    is_sequel: bool = False
    sequel_to_arc_id: Optional[int] = None
    themes: Optional[list[str]] = None
    characters_involved: Optional[list[str]] = None
    plot_summary: Optional[str] = None
    recommended_reading_order: bool = False
    skip_notes: Optional[str] = None
    contains_major_spoilers_for: Optional[list[str]] = None


class StoryArcUpdate(BaseModel):
    """Update a story arc"""

    arc_title: Optional[str] = None
    description: Optional[str] = None
    is_crossover: Optional[bool] = None
    crossover_event_name: Optional[str] = None
    related_series: Optional[list[str]] = None
    start_issue_number: Optional[str] = None
    end_issue_number: Optional[str] = None
    issue_count: Optional[int] = None
    start_publication_date: Optional[datetime] = None
    end_publication_date: Optional[datetime] = None
    sequence_number: Optional[int] = None
    is_prequel: Optional[bool] = None
    is_sequel: Optional[bool] = None
    sequel_to_arc_id: Optional[int] = None
    themes: Optional[list[str]] = None
    characters_involved: Optional[list[str]] = None
    plot_summary: Optional[str] = None
    recommended_reading_order: Optional[bool] = None
    skip_notes: Optional[str] = None
    contains_major_spoilers_for: Optional[list[str]] = None


class StoryArcResponse(BaseModel):
    """Response model for story arc"""

    id: int
    series_id: int
    arc_title: str
    description: Optional[str]
    is_crossover: bool
    crossover_event_name: Optional[str]
    related_series: Optional[list[str]]
    start_issue_number: Optional[str]
    end_issue_number: Optional[str]
    issue_count: Optional[int]
    start_publication_date: Optional[datetime]
    end_publication_date: Optional[datetime]
    sequence_number: Optional[int]
    is_prequel: bool
    is_sequel: bool
    sequel_to_arc_id: Optional[int]
    themes: Optional[list[str]]
    characters_involved: Optional[list[str]]
    plot_summary: Optional[str]
    recommended_reading_order: bool
    skip_notes: Optional[str]
    contains_major_spoilers_for: Optional[list[str]]
    created_at: datetime | None = None
    updated_at: Optional[datetime]

    model_config = ConfigDict(from_attributes=True)


# ============================================================================
# Content Advisory Schemas
# ============================================================================


class ComicContentAdvisoryCreate(BaseModel):
    """Create a comic content advisory"""

    issue_id: int
    warning_type: str
    severity: Optional[str] = None
    description: str
    appears_in_pages: Optional[str] = None
    recurring: bool = False


class ComicContentAdvisoryResponse(BaseModel):
    """Response model for comic content advisory"""

    id: int
    issue_id: int
    warning_type: str
    severity: Optional[str]
    description: str
    appears_in_pages: Optional[str]
    recurring: bool
    created_at: datetime | None = None
    model_config = ConfigDict(from_attributes=True)


# ============================================================================
# Reading Order Event Schemas
# ============================================================================


class ReadingOrderEventCreate(BaseModel):
    """Create a reading order event"""

    event_name: str
    description: Optional[str] = None
    event_type: Optional[str] = None
    primary_series: Optional[list[str]] = None
    crossover_series: Optional[list[str]] = None
    total_issues: Optional[int] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None


class ReadingOrderEventResponse(BaseModel):
    """Response model for reading order event"""

    id: int
    event_name: str
    description: Optional[str]
    event_type: Optional[str]
    primary_series: Optional[list[str]]
    crossover_series: Optional[list[str]]
    total_issues: Optional[int]
    start_date: Optional[datetime]
    end_date: Optional[datetime]
    created_at: datetime | None = None
    updated_at: Optional[datetime]

    model_config = ConfigDict(from_attributes=True)


# ============================================================================
# Composite Schemas
# ============================================================================


class ComicSeriesDetailResponse(ComicSeriesResponse):
    """Detailed comic series response with related data"""

    issue_count: Optional[int] = None
    story_arc_count: Optional[int] = None


class ComicIssueDetailResponse(ComicIssueResponse):
    """Detailed comic issue response with related data"""

    variant_covers: Optional[list[VariantCoverResponse]] = None
    creators: Optional[list[ComicIssueCreatorResponse]] = None
    content_advisories: Optional[list[ComicContentAdvisoryResponse]] = None


class QuickAddComicIssueRequest(BaseModel):
    """Quick add comic issue request"""

    series_id: int
    issue_number: str
    catalog_item_id: int
    issue_title: Optional[str] = None
    publication_date: Optional[datetime] = None
    isbn: Optional[str] = None
    page_count: Optional[int] = None
