# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Pydantic schemas for archival collection-level cataloging."""

from __future__ import annotations

from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field

from app.schemas._base import StrictInputSchema

from app.models.archival import ArchivalLevel, FindingAidStatus


# -- Component --------------------------------------------------------------

class ArchivalComponentBase(BaseModel):
    level: ArchivalLevel = ArchivalLevel.series
    identifier: str | None = Field(None, max_length=100)
    title: str = Field(..., max_length=500)
    parent_id: int | None = None
    date_inclusive_start: date | None = None
    date_inclusive_end: date | None = None
    date_inclusive_text: str | None = Field(None, max_length=255)
    extent: str | None = Field(None, max_length=255)
    scope_and_content: str | None = None
    arrangement: str | None = None
    access_restrictions: str | None = None
    container_summary: str | None = Field(None, max_length=255)
    sort_order: int = 0
    catalog_item_id: int | None = None


class ArchivalComponentCreate(StrictInputSchema, ArchivalComponentBase):
    pass


class ArchivalComponentUpdate(StrictInputSchema):
    level: ArchivalLevel | None = None
    identifier: str | None = Field(None, max_length=100)
    title: str | None = Field(None, max_length=500)
    parent_id: int | None = None
    date_inclusive_start: date | None = None
    date_inclusive_end: date | None = None
    date_inclusive_text: str | None = Field(None, max_length=255)
    extent: str | None = Field(None, max_length=255)
    scope_and_content: str | None = None
    arrangement: str | None = None
    access_restrictions: str | None = None
    container_summary: str | None = Field(None, max_length=255)
    sort_order: int | None = None
    catalog_item_id: int | None = None


class ArchivalComponentResponse(ArchivalComponentBase):
    id: int
    collection_id: int
    created_at: datetime | None = None
    updated_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class ArchivalComponentNode(ArchivalComponentResponse):
    """Component with nested children, used for finding-aid tree responses."""
    children: list[ArchivalComponentNode] = Field(default_factory=list)


ArchivalComponentNode.model_rebuild()


# -- Collection -------------------------------------------------------------

class ArchivalCollectionBase(BaseModel):
    identifier: str = Field(..., max_length=100)
    title: str = Field(..., max_length=500)
    creator: str | None = Field(None, max_length=500)
    repository: str | None = Field(None, max_length=255)
    date_inclusive_start: date | None = None
    date_inclusive_end: date | None = None
    date_inclusive_text: str | None = Field(None, max_length=255)
    date_bulk_start: date | None = None
    date_bulk_end: date | None = None
    extent: str | None = Field(None, max_length=255)
    languages: str | None = Field(None, max_length=255)
    scope_and_content: str | None = None
    biographical_historical: str | None = None
    arrangement: str | None = None
    processing_info: str | None = None
    acquisition_info: str | None = None
    custodial_history: str | None = None
    access_restrictions: str | None = None
    use_restrictions: str | None = None
    preferred_citation: str | None = None
    related_materials: str | None = None
    finding_aid_url: str | None = Field(None, max_length=500)
    finding_aid_status: FindingAidStatus = FindingAidStatus.draft


class ArchivalCollectionCreate(StrictInputSchema, ArchivalCollectionBase):
    pass


class ArchivalCollectionUpdate(StrictInputSchema):
    identifier: str | None = Field(None, max_length=100)
    title: str | None = Field(None, max_length=500)
    creator: str | None = Field(None, max_length=500)
    repository: str | None = Field(None, max_length=255)
    date_inclusive_start: date | None = None
    date_inclusive_end: date | None = None
    date_inclusive_text: str | None = Field(None, max_length=255)
    date_bulk_start: date | None = None
    date_bulk_end: date | None = None
    extent: str | None = Field(None, max_length=255)
    languages: str | None = Field(None, max_length=255)
    scope_and_content: str | None = None
    biographical_historical: str | None = None
    arrangement: str | None = None
    processing_info: str | None = None
    acquisition_info: str | None = None
    custodial_history: str | None = None
    access_restrictions: str | None = None
    use_restrictions: str | None = None
    preferred_citation: str | None = None
    related_materials: str | None = None
    finding_aid_url: str | None = Field(None, max_length=500)
    finding_aid_status: FindingAidStatus | None = None


class ArchivalCollectionResponse(ArchivalCollectionBase):
    id: int
    published_at: datetime | None = None
    created_by_id: int | None = None
    created_at: datetime | None = None
    updated_at: datetime | None = None
    component_count: int | None = None

    model_config = ConfigDict(from_attributes=True)


class ArchivalCollectionListResponse(BaseModel):
    items: list[ArchivalCollectionResponse]
    total: int
    page: int
    per_page: int


class ArchivalCollectionDetailResponse(ArchivalCollectionResponse):
    components: list[ArchivalComponentNode] = Field(default_factory=list)


# -- EAD3 import payload ----------------------------------------------------

class EADImportRequest(StrictInputSchema):
    ead_xml: str = Field(..., description="EAD3 XML document as a string.")
    overwrite_identifier: str | None = Field(
        None, max_length=100,
        description="If provided, overrides the identifier extracted from the EAD3 document.",
    )
